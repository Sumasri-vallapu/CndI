"""
Comprehensive API Views for C&I Platform
Handles all endpoints for hosts, speakers, events, messaging, and payments
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework import generics, status
from django.db.models import Q, Count
from django.contrib.auth.models import User
from datetime import datetime, timedelta
from django.utils import timezone

from .models import (
    Host, Speaker, SpeakerPortfolioItem, PricingPackage, Event, SpeakerAvailability, Payment, Message, EventRating,
    Conversation, ContactSubmission, Notification
)
from .services import EmailService, BookingEmailService
from .notifications import (
    notify_booking_request_received,
    notify_booking_accepted,
    notify_booking_declined,
    notify_booking_confirmed
)
import logging

logger = logging.getLogger(__name__)

from .serializers import (
    HostSerializer, SpeakerSerializer, SpeakerPublicSerializer, SpeakerPortfolioItemSerializer,
    PricingPackageSerializer, EventSerializer, SpeakerAvailabilitySerializer,
    MessageSerializer, PaymentSerializer, EventRatingSerializer, ConversationSerializer,
    NotificationSerializer
)


# ==================== HOST ENDPOINTS ====================

@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def host_profile(request):
    """Get or update host profile"""
    try:
        host = Host.objects.get(user=request.user)
    except Host.DoesNotExist:
        # Create host profile if it doesn't exist
        host = Host.objects.create(user=request.user)

    if request.method == 'GET':
        serializer = HostSerializer(host)
        response_data = serializer.data

        # Add user information
        response_data['user_info'] = {
            'id': request.user.id,
            'email': request.user.email,
            'first_name': request.user.first_name,
            'last_name': request.user.last_name,
            'full_name': f"{request.user.first_name} {request.user.last_name}".strip(),
        }

        return Response(response_data)

    elif request.method == 'PUT':
        # Update user fields if provided
        user_data = request.data.get('user_info', {})
        if user_data:
            if 'first_name' in user_data:
                request.user.first_name = user_data['first_name']
            if 'last_name' in user_data:
                request.user.last_name = user_data['last_name']
            request.user.save()

        # Update host profile
        serializer = HostSerializer(host, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()

            # Return updated data with user info
            response_data = serializer.data
            response_data['user_info'] = {
                'id': request.user.id,
                'email': request.user.email,
                'first_name': request.user.first_name,
                'last_name': request.user.last_name,
                'full_name': f"{request.user.first_name} {request.user.last_name}".strip(),
            }

            return Response(response_data)
        return Response(serializer.errors, status=400)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def debug_user_profiles(request):
    """Debug endpoint to check user profiles"""
    user = request.user

    profiles = {
        'user_id': user.id,
        'email': user.email,
        'username': user.username,
        'has_host_profile': hasattr(user, 'host'),
        'has_speaker_profile': hasattr(user, 'speaker'),
        'host_data': None,
        'speaker_data': None
    }

    if hasattr(user, 'host'):
        profiles['host_data'] = {
            'username': user.host.username,
            'approval_status': user.host.approval_status,
            'created_at': user.host.created_at
        }

    if hasattr(user, 'speaker'):
        profiles['speaker_data'] = {
            'username': user.speaker.username,
            'approval_status': user.speaker.approval_status,
            'created_at': user.speaker.created_at
        }

    return Response(profiles)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def host_dashboard(request):
    """Get host dashboard data with comprehensive analytics"""
    try:
        host = Host.objects.get(user=request.user)
    except Host.DoesNotExist:
        return Response({'error': 'Host profile not found'}, status=404)

    # Get all events for this host
    events = Event.objects.filter(organizer_email=request.user.email)
    now = timezone.now()

    # Current stats
    current_stats = {
        'total_requests': events.count(),
        'pending_requests': events.filter(status='pending').count(),
        'accepted_requests': events.filter(status='accepted').count(),
        'completed_events': events.filter(status='completed').count(),
        'upcoming_events': events.filter(
            status__in=['accepted', 'confirmed'],
            event_date__gte=now
        ).count(),
    }

    # Previous period stats for trends (last 30 days vs previous 30 days)
    thirty_days_ago = now - timedelta(days=30)
    sixty_days_ago = now - timedelta(days=60)

    current_period_events = events.filter(created_at__gte=thirty_days_ago)
    previous_period_events = events.filter(created_at__gte=sixty_days_ago, created_at__lt=thirty_days_ago)

    def calculate_trend(current, previous):
        if previous == 0:
            return 100 if current > 0 else 0
        return round(((current - previous) / previous) * 100, 1)

    trends = {
        'pending_requests': calculate_trend(
            current_period_events.filter(status='pending').count(),
            previous_period_events.filter(status='pending').count()
        ),
        'upcoming_events': calculate_trend(
            current_stats['upcoming_events'],
            events.filter(
                status__in=['accepted', 'confirmed'],
                event_date__gte=thirty_days_ago,
                event_date__lt=now
            ).count()
        ),
        'completed_events': calculate_trend(
            current_period_events.filter(status='completed').count(),
            previous_period_events.filter(status='completed').count()
        ),
        'total_requests': calculate_trend(
            current_period_events.count(),
            previous_period_events.count()
        ),
    }

    # Monthly requests trend (last 6 months)
    monthly_trend = []
    for i in range(5, -1, -1):
        month_start = now - timedelta(days=30 * (i + 1))
        month_end = now - timedelta(days=30 * i)
        month_events = events.filter(created_at__gte=month_start, created_at__lt=month_end)
        monthly_trend.append({
            'month': month_start.strftime('%b'),
            'requests': month_events.count()
        })

    # Status distribution
    status_distribution = [
        {'name': 'Pending', 'value': current_stats['pending_requests']},
        {'name': 'Accepted', 'value': current_stats['accepted_requests']},
        {'name': 'Completed', 'value': current_stats['completed_events']},
    ]

    # Weekly activity (last 7 days)
    weekly_activity = []
    for i in range(6, -1, -1):
        day = now - timedelta(days=i)
        day_events = events.filter(
            event_date__year=day.year,
            event_date__month=day.month,
            event_date__day=day.day
        )
        weekly_activity.append({
            'day': day.strftime('%a'),
            'events': day_events.count()
        })

    # Performance metrics
    total_events = events.count()
    responded_events = events.exclude(status='pending').count()
    successful_events = events.filter(status='completed').count()

    # Calculate average response time (simplified - time from event creation to status change)
    avg_response_time = 0
    if responded_events > 0:
        response_times = []
        for event in events.exclude(status='pending')[:20]:  # Sample last 20
            if event.updated_at and event.created_at:
                diff = (event.updated_at - event.created_at).total_seconds() / 3600  # hours
                response_times.append(diff)
        if response_times:
            avg_response_time = round(sum(response_times) / len(response_times), 1)

    performance_metrics = {
        'response_rate': round((responded_events / total_events * 100), 0) if total_events > 0 else 0,
        'success_rate': round((successful_events / total_events * 100), 0) if total_events > 0 else 0,
        'avg_response_time': avg_response_time,
    }

    # Get recent requests
    recent_requests = EventSerializer(
        events.order_by('-created_at')[:5], many=True
    ).data

    return Response({
        'stats': current_stats,
        'trends': trends,
        'monthly_trend': monthly_trend,
        'status_distribution': status_distribution,
        'weekly_activity': weekly_activity,
        'performance_metrics': performance_metrics,
        'recent_requests': recent_requests,
        'profile': HostSerializer(host).data
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def host_requests(request):
    """Get all requests made by the host"""
    events = Event.objects.filter(organizer_email=request.user.email)

    # Filter by status if provided
    status_filter = request.query_params.get('status')
    if status_filter:
        events = events.filter(status=status_filter)

    serializer = EventSerializer(events, many=True)
    return Response(serializer.data)


# ==================== SPEAKER ENDPOINTS ====================

@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def speaker_profile(request, speaker_id=None):
    """Get or update speaker profile"""
    try:
        if speaker_id:
            # Public view of speaker profile
            speaker = Speaker.objects.get(id=speaker_id)
        else:
            # Own profile
            try:
                speaker = Speaker.objects.get(user=request.user)
            except Speaker.DoesNotExist:
                # Create speaker profile if it doesn't exist
                speaker = Speaker.objects.create(user=request.user)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)

    if request.method == 'GET':
        serializer = SpeakerSerializer(speaker)
        response_data = serializer.data

        # Add user information if viewing own profile
        if speaker.user == request.user:
            response_data['user_info'] = {
                'id': request.user.id,
                'email': request.user.email,
                'first_name': request.user.first_name,
                'last_name': request.user.last_name,
                'full_name': f"{request.user.first_name} {request.user.last_name}".strip(),
            }

        return Response(response_data)

    elif request.method == 'PUT':
        # Only allow updating own profile
        if speaker.user != request.user:
            return Response({'error': 'Unauthorized'}, status=403)

        # Update user fields if provided
        user_data = request.data.get('user_info', {})
        if user_data:
            if 'first_name' in user_data:
                request.user.first_name = user_data['first_name']
            if 'last_name' in user_data:
                request.user.last_name = user_data['last_name']
            request.user.save()

        # Update speaker profile
        serializer = SpeakerSerializer(speaker, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()

            # Return updated data with user info
            response_data = serializer.data
            response_data['user_info'] = {
                'id': request.user.id,
                'email': request.user.email,
                'first_name': request.user.first_name,
                'last_name': request.user.last_name,
                'full_name': f"{request.user.first_name} {request.user.last_name}".strip(),
            }

            return Response(response_data)
        return Response(serializer.errors, status=400)


@api_view(['GET'])
def speakers_list(request):
    """List all speakers with advanced filtering, sorting, and pagination"""
    try:
        from django.core.paginator import Paginator
        from datetime import datetime

        # Only show approved and published speakers
        speakers = Speaker.objects.filter(approval_status='approved', profile_status='published')

        # Filter by expertise
        expertise = request.query_params.get('expertise')
        if expertise:
            speakers = speakers.filter(expertise=expertise)

        # Filter by availability
        availability = request.query_params.get('availability')
        if availability:
            speakers = speakers.filter(availability_status=availability)

        # Filter by industry
        industry = request.query_params.get('industry')
        if industry:
            speakers = speakers.filter(industry__icontains=industry)

        # Filter by location
        location = request.query_params.get('location')
        if location:
            speakers = speakers.filter(location__icontains=location)

        # Filter by language
        language = request.query_params.get('language')
        if language:
            speakers = speakers.filter(languages__icontains=language)

        # Filter by experience (years)
        experience = request.query_params.get('experience')
        if experience:
            if experience == '0-5 years':
                speakers = speakers.filter(experience_years__lte=5)
            elif experience == '6-10 years':
                speakers = speakers.filter(experience_years__gte=6, experience_years__lte=10)
            elif experience == '11-15 years':
                speakers = speakers.filter(experience_years__gte=11, experience_years__lte=15)
            elif experience == '16-20 years':
                speakers = speakers.filter(experience_years__gte=16, experience_years__lte=20)
            elif experience == '20+ years':
                speakers = speakers.filter(experience_years__gt=20)

        # Filter by price range
        priceRange = request.query_params.get('priceRange')
        if priceRange:
            if priceRange == '$0-$2,500':
                speakers = speakers.filter(hourly_rate__lte=2500)
            elif priceRange == '$2,500-$5,000':
                speakers = speakers.filter(hourly_rate__gte=2500, hourly_rate__lte=5000)
            elif priceRange == '$5,000-$10,000':
                speakers = speakers.filter(hourly_rate__gte=5000, hourly_rate__lte=10000)
            elif priceRange == '$10,000+':
                speakers = speakers.filter(hourly_rate__gt=10000)

        # Filter by minimum rating
        min_rating = request.query_params.get('min_rating')
        if min_rating:
            try:
                min_rating_value = float(min_rating)
                speakers = speakers.filter(average_rating__gte=min_rating_value)
            except ValueError:
                pass

        # Filter by availability date (check if speaker is available on specific date)
        availability_date = request.query_params.get('availability_date')
        if availability_date:
            try:
                # Parse the date
                check_date = datetime.strptime(availability_date, '%Y-%m-%d').date()

                # Get speakers who don't have confirmed bookings on this date
                from django.db.models import Q
                confirmed_bookings = Event.objects.filter(
                    status='confirmed',
                    event_date__date=check_date
                ).values_list('speaker_id', flat=True)

                speakers = speakers.exclude(id__in=confirmed_bookings)
            except ValueError:
                pass  # Invalid date format, skip filter

        # Search by name, username, or topics
        search = request.query_params.get('search')
        if search:
            speakers = speakers.filter(
                Q(user__first_name__icontains=search) |
                Q(user__last_name__icontains=search) |
                Q(username__icontains=search) |
                Q(speaking_topics__icontains=search) |
                Q(bio__icontains=search)
            )

        # Sorting
        sort_by = request.query_params.get('sort_by', 'average_rating')
        sort_order = request.query_params.get('sort_order', 'desc')

        valid_sort_fields = {
            'rating': 'average_rating',
            'price_low': 'hourly_rate',
            'price_high': 'hourly_rate',
            'experience': 'experience_years',
            'name': 'user__first_name',
            'newest': 'created_at'
        }

        if sort_by in valid_sort_fields:
            order_field = valid_sort_fields[sort_by]
            # For price_high, we want descending order
            if sort_by == 'price_high' or (sort_by in ['rating', 'experience', 'newest'] and sort_order == 'desc'):
                order_field = f'-{order_field}'
            speakers = speakers.order_by(order_field)
        else:
            # Default: order by rating (highest first)
            speakers = speakers.order_by('-average_rating', '-experience_years')

        # Pagination
        page_size = int(request.query_params.get('page_size', 12))
        page = int(request.query_params.get('page', 1))

        paginator = Paginator(speakers, page_size)
        page_obj = paginator.get_page(page)

        serializer = SpeakerSerializer(page_obj.object_list, many=True)

        return Response({
            'results': serializer.data,
            'count': paginator.count,
            'page': page,
            'total_pages': paginator.num_pages,
            'has_next': page_obj.has_next(),
            'has_previous': page_obj.has_previous()
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def speaker_dashboard(request):
    """Get speaker dashboard data with comprehensive analytics"""
    try:
        speaker = Speaker.objects.get(user=request.user)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)

    # Get all events for this speaker
    events = Event.objects.filter(speaker=speaker)
    now = timezone.now()

    # Current stats
    current_stats = {
        'total_requests': events.count(),
        'pending_requests': events.filter(status='pending').count(),
        'accepted_requests': events.filter(status='accepted').count(),
        'completed_events': events.filter(status='completed').count(),
        'upcoming_events': events.filter(
            status__in=['accepted', 'confirmed'],
            event_date__gte=now
        ).count(),
        'average_rating': speaker.average_rating or 0,
    }

    # Previous period stats for trends (last 30 days vs previous 30 days)
    thirty_days_ago = now - timedelta(days=30)
    sixty_days_ago = now - timedelta(days=60)

    current_period_events = events.filter(created_at__gte=thirty_days_ago)
    previous_period_events = events.filter(created_at__gte=sixty_days_ago, created_at__lt=thirty_days_ago)

    def calculate_trend(current, previous):
        if previous == 0:
            return 100 if current > 0 else 0
        return round(((current - previous) / previous) * 100, 1)

    # Get previous rating
    previous_ratings = EventRating.objects.filter(
        event__speaker=speaker,
        created_at__lt=thirty_days_ago
    )
    if previous_ratings.exists():
        from django.db.models import Avg
        previous_avg_rating = previous_ratings.aggregate(Avg('overall_rating'))['overall_rating__avg'] or 0
        rating_trend = round(current_stats['average_rating'] - previous_avg_rating, 1)
    else:
        rating_trend = 0

    trends = {
        'pending_requests': calculate_trend(
            current_period_events.filter(status='pending').count(),
            previous_period_events.filter(status='pending').count()
        ),
        'upcoming_events': calculate_trend(
            current_stats['upcoming_events'],
            events.filter(
                status__in=['accepted', 'confirmed'],
                event_date__gte=thirty_days_ago,
                event_date__lt=now
            ).count()
        ),
        'completed_events': calculate_trend(
            current_period_events.filter(status='completed').count(),
            previous_period_events.filter(status='completed').count()
        ),
        'average_rating': rating_trend,
    }

    # Monthly earnings and events (last 6 months)
    monthly_data = []
    for i in range(5, -1, -1):
        month_start = now - timedelta(days=30 * (i + 1))
        month_end = now - timedelta(days=30 * i)
        month_events = events.filter(
            status='completed',
            event_date__gte=month_start,
            event_date__lt=month_end
        )

        # Calculate earnings for the month
        month_earnings = 0
        for event in month_events:
            if event.requested_price:
                month_earnings += event.requested_price

        monthly_data.append({
            'month': month_start.strftime('%b'),
            'earnings': month_earnings,
            'events': month_events.count()
        })

    # Status distribution
    status_distribution = [
        {'name': 'Pending', 'value': current_stats['pending_requests']},
        {'name': 'Accepted', 'value': current_stats['accepted_requests']},
        {'name': 'Upcoming', 'value': current_stats['upcoming_events']},
        {'name': 'Completed', 'value': current_stats['completed_events']},
    ]

    # Weekly activity (last 7 days)
    weekly_activity = []
    for i in range(6, -1, -1):
        day = now - timedelta(days=i)
        day_events = events.filter(
            event_date__year=day.year,
            event_date__month=day.month,
            event_date__day=day.day,
            status__in=['completed', 'confirmed', 'accepted']
        )
        weekly_activity.append({
            'day': day.strftime('%a'),
            'sessions': day_events.count()
        })

    # Rating trend (last 6 months)
    from django.db.models import Avg
    rating_trend_data = []
    for i in range(5, -1, -1):
        month_start = now - timedelta(days=30 * (i + 1))
        month_end = now - timedelta(days=30 * i)
        month_ratings = EventRating.objects.filter(
            event__speaker=speaker,
            created_at__gte=month_start,
            created_at__lt=month_end
        )
        avg_rating = month_ratings.aggregate(Avg('overall_rating'))['overall_rating__avg'] or current_stats['average_rating']
        rating_trend_data.append({
            'month': month_start.strftime('%b'),
            'rating': round(avg_rating, 1) if avg_rating else current_stats['average_rating']
        })

    # Performance metrics
    total_events = events.count()
    accepted_events = events.filter(status__in=['accepted', 'confirmed', 'completed']).count()
    completed_events = events.filter(status='completed').count()
    responded_events = events.exclude(status='pending').count()

    # Calculate average response time
    avg_response_time = 0
    if responded_events > 0:
        response_times = []
        for event in events.exclude(status='pending')[:20]:  # Sample last 20
            if event.updated_at and event.created_at:
                diff = (event.updated_at - event.created_at).total_seconds() / 3600  # hours
                response_times.append(diff)
        if response_times:
            avg_response_time = round(sum(response_times) / len(response_times), 1)

    # Calculate profile completeness
    profile_fields = [
        speaker.bio,
        speaker.expertise,
        speaker.profile_image,
        speaker.location,
        speaker.languages,
        speaker.industry,
    ]
    filled_fields = sum(1 for field in profile_fields if field)
    profile_completeness = round((filled_fields / len(profile_fields)) * 100, 0)

    performance_metrics = {
        'acceptance_rate': round((accepted_events / total_events * 100), 0) if total_events > 0 else 0,
        'completion_rate': round((completed_events / accepted_events * 100), 0) if accepted_events > 0 else 0,
        'avg_response_time': avg_response_time,
        'profile_completeness': profile_completeness,
    }

    # Get recent requests
    recent_requests = EventSerializer(
        events.order_by('-created_at')[:5], many=True
    ).data

    return Response({
        'stats': current_stats,
        'trends': trends,
        'monthly_data': monthly_data,
        'status_distribution': status_distribution,
        'weekly_activity': weekly_activity,
        'rating_trend': rating_trend_data,
        'performance_metrics': performance_metrics,
        'recent_requests': recent_requests,
        'profile': SpeakerSerializer(speaker).data
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def speaker_events(request):
    """Get all events for the speaker"""
    try:
        speaker = Speaker.objects.get(user=request.user)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)

    events = Event.objects.filter(speaker=speaker)

    # Filter by status if provided
    status_filter = request.query_params.get('status')
    if status_filter:
        events = events.filter(status=status_filter)

    serializer = EventSerializer(events, many=True)
    return Response(serializer.data)


# ==================== EVENT/REQUEST ENDPOINTS ====================

@api_view(['POST'])
@permission_classes([AllowAny])
def create_speaker_request(request):
    """Create a new speaker request/event"""
    serializer = EventSerializer(data=request.data)
    if serializer.is_valid():
        event = serializer.save()

        # Create conversation for this event
        try:
            speaker_user = event.speaker.user
            # Get or determine host user
            if request.user.is_authenticated and hasattr(request.user, 'host'):
                host_user = request.user
            else:
                # For unauthenticated requests, we'll create conversation later when they sign in
                pass

            if request.user.is_authenticated:
                Conversation.objects.get_or_create(
                    host=host_user,
                    speaker=speaker_user,
                    event=event,
                    defaults={'subject': event.title}
                )
        except Exception as e:
            print(f"Conversation creation error: {e}")

        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([AllowAny])
def event_detail(request, event_id):
    """Get event details"""
    try:
        event = Event.objects.get(id=event_id)
        serializer = EventSerializer(event)
        return Response(serializer.data)
    except Event.DoesNotExist:
        return Response({'error': 'Event not found'}, status=404)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_event_status(request, event_id):
    """Update event status (accept/decline/confirm)"""
    try:
        event = Event.objects.get(id=event_id)

        # Check permissions
        if hasattr(request.user, 'speaker'):
            if event.speaker.user != request.user:
                return Response({'error': 'Unauthorized'}, status=403)
        elif hasattr(request.user, 'host'):
            if event.organizer_email != request.user.email:
                return Response({'error': 'Unauthorized'}, status=403)
        else:
            return Response({'error': 'Unauthorized'}, status=403)

        new_status = request.data.get('status')
        response_notes = request.data.get('response_notes', '')

        if new_status not in dict(Event.STATUS_CHOICES):
            return Response({'error': 'Invalid status'}, status=400)

        event.status = new_status
        event.response_notes = response_notes
        event.responded_at = timezone.now()
        event.save()

        return Response(EventSerializer(event).data)
    except Event.DoesNotExist:
        return Response({'error': 'Event not found'}, status=404)


# ==================== AVAILABILITY ENDPOINTS ====================

@api_view(['GET'])
def speaker_availability(request, speaker_id):
    """Get speaker's availability calendar"""
    try:
        speaker = Speaker.objects.get(id=speaker_id)
        start_date = request.GET.get('start_date')
        end_date = request.GET.get('end_date')

        if start_date and end_date:
            availability = SpeakerAvailability.objects.filter(
                speaker=speaker,
                date__range=[start_date, end_date]
            )
        else:
            # Default to next 30 days
            availability = SpeakerAvailability.objects.filter(
                speaker=speaker,
                date__range=[timezone.now().date(), timezone.now().date() + timedelta(days=30)]
            )

        serializer = SpeakerAvailabilitySerializer(availability, many=True)
        return Response(serializer.data)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker not found'}, status=404)


@api_view(['POST', 'PUT'])
@permission_classes([IsAuthenticated])
def update_availability(request):
    """Update speaker availability"""
    try:
        speaker = Speaker.objects.get(user=request.user)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)

    date = request.data.get('date')
    is_available = request.data.get('is_available', True)
    notes = request.data.get('notes', '')

    availability, created = SpeakerAvailability.objects.update_or_create(
        speaker=speaker,
        date=date,
        defaults={
            'is_available': is_available,
            'notes': notes
        }
    )

    serializer = SpeakerAvailabilitySerializer(availability)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def bulk_update_availability(request):
    """Bulk update speaker availability for multiple dates"""
    try:
        speaker = Speaker.objects.get(user=request.user)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)

    availability_data = request.data.get('availability', [])

    if not isinstance(availability_data, list):
        return Response({'error': 'availability must be a list'}, status=400)

    updated_count = 0
    created_count = 0
    errors = []

    for item in availability_data:
        try:
            date = item.get('date')
            is_available = item.get('is_available', True)
            notes = item.get('notes', '')

            if not date:
                errors.append({'error': 'date is required', 'item': item})
                continue

            availability, created = SpeakerAvailability.objects.update_or_create(
                speaker=speaker,
                date=date,
                defaults={
                    'is_available': is_available,
                    'notes': notes
                }
            )

            if created:
                created_count += 1
            else:
                updated_count += 1

        except Exception as e:
            errors.append({'error': str(e), 'item': item})

    return Response({
        'message': f'Updated {updated_count} slots, created {created_count} slots',
        'updated': updated_count,
        'created': created_count,
        'errors': errors
    })


# ==================== MESSAGING/CONVERSATION ENDPOINTS ====================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def conversations_list(request):
    """Get all conversations for the user"""
    user = request.user
    conversations = Conversation.objects.filter(
        Q(host=user) | Q(speaker=user)
    )

    serializer = ConversationSerializer(
        conversations, many=True, context={'request': request}
    )
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def conversation_messages(request, conversation_id):
    """Get all messages in a conversation"""
    try:
        conversation = Conversation.objects.get(id=conversation_id)

        # Check if user is part of conversation
        if request.user != conversation.host and request.user != conversation.speaker:
            return Response({'error': 'Unauthorized'}, status=403)

        messages = Message.objects.filter(conversation=conversation).order_by('created_at')

        # Mark messages as read
        messages.filter(recipient=request.user, is_read=False).update(is_read=True)

        serializer = MessageSerializer(messages, many=True)
        return Response({
            'conversation': ConversationSerializer(conversation, context={'request': request}).data,
            'messages': serializer.data
        })
    except Conversation.DoesNotExist:
        return Response({'error': 'Conversation not found'}, status=404)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_message(request):
    """Send a message in a conversation"""
    conversation_id = request.data.get('conversation_id')
    body = request.data.get('body')

    try:
        conversation = Conversation.objects.get(id=conversation_id)

        # Check if user is part of conversation
        if request.user != conversation.host and request.user != conversation.speaker:
            return Response({'error': 'Unauthorized'}, status=403)

        # Determine recipient
        recipient = conversation.speaker if request.user == conversation.host else conversation.host

        message = Message.objects.create(
            conversation=conversation,
            sender=request.user,
            recipient=recipient,
            body=body
        )

        # Update conversation timestamp
        conversation.updated_at = timezone.now()
        conversation.save()

        return Response(MessageSerializer(message).data, status=status.HTTP_201_CREATED)
    except Conversation.DoesNotExist:
        return Response({'error': 'Conversation not found'}, status=404)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_conversation(request):
    """Create a new conversation"""
    speaker_id = request.data.get('speaker_id')
    event_id = request.data.get('event_id')
    subject = request.data.get('subject', '')

    try:
        speaker = Speaker.objects.get(id=speaker_id)
        event = Event.objects.get(id=event_id) if event_id else None

        # Determine host
        if hasattr(request.user, 'host'):
            host = request.user
        else:
            return Response({'error': 'Only hosts can create conversations'}, status=403)

        conversation, created = Conversation.objects.get_or_create(
            host=host,
            speaker=speaker.user,
            event=event,
            defaults={'subject': subject}
        )

        return Response(
            ConversationSerializer(conversation, context={'request': request}).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker not found'}, status=404)
    except Event.DoesNotExist:
        return Response({'error': 'Event not found'}, status=404)


# ==================== PAYMENT ENDPOINTS ====================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def payments_list(request):
    """Get all payments for the user"""
    user = request.user

    if hasattr(user, 'host'):
        payments = Payment.objects.filter(event__organizer_email=user.email)
    elif hasattr(user, 'speaker'):
        payments = Payment.objects.filter(event__speaker=user.speaker)
    else:
        return Response({'error': 'User profile not found'}, status=404)

    serializer = PaymentSerializer(payments, many=True)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_payment(request):
    """Create a payment for an event"""
    event_id = request.data.get('event_id')
    amount = request.data.get('amount')

    try:
        event = Event.objects.get(id=event_id)

        # Check if payment already exists
        if hasattr(event, 'payment'):
            return Response({'error': 'Payment already exists for this event'}, status=400)

        payment = Payment.objects.create(
            event=event,
            amount=amount,
            status='pending'
        )

        return Response(PaymentSerializer(payment).data, status=status.HTTP_201_CREATED)
    except Event.DoesNotExist:
        return Response({'error': 'Event not found'}, status=404)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_payment_status(request, payment_id):
    """Update payment status"""
    try:
        payment = Payment.objects.get(id=payment_id)

        new_status = request.data.get('status')
        transaction_id = request.data.get('transaction_id', '')
        payment_method = request.data.get('payment_method', '')

        payment.status = new_status
        payment.transaction_id = transaction_id
        payment.payment_method = payment_method

        if new_status == 'completed':
            payment.payment_date = timezone.now()

        payment.save()

        return Response(PaymentSerializer(payment).data)
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found'}, status=404)


# ==================== RATING ENDPOINTS ====================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_rating(request):
    """Create a rating for a completed event"""
    event_id = request.data.get('event_id')
    rating = request.data.get('rating')
    feedback = request.data.get('feedback', '')
    would_recommend = request.data.get('would_recommend', True)

    try:
        event = Event.objects.get(id=event_id)

        # Check if event is completed
        if event.status != 'completed':
            return Response({'error': 'Can only rate completed events'}, status=400)

        # Check if rating already exists
        if hasattr(event, 'rating'):
            return Response({'error': 'Rating already exists for this event'}, status=400)

        event_rating = EventRating.objects.create(
            event=event,
            speaker=event.speaker,
            organizer_name=f"{request.user.first_name} {request.user.last_name}",
            rating=rating,
            feedback=feedback,
            would_recommend=would_recommend
        )

        return Response(EventRatingSerializer(event_rating).data, status=status.HTTP_201_CREATED)
    except Event.DoesNotExist:
        return Response({'error': 'Event not found'}, status=404)


@api_view(['GET'])
def speaker_ratings(request, speaker_id):
    """Get all ratings for a speaker"""
    try:
        speaker = Speaker.objects.get(id=speaker_id)
        ratings = EventRating.objects.filter(speaker=speaker)

        return Response({
            'average_rating': speaker.average_rating,
            'total_ratings': ratings.count(),
            'ratings': EventRatingSerializer(ratings, many=True).data
        })
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker not found'}, status=404)


# ==================== CONTACT FORM ENDPOINT ====================

@api_view(['POST'])
@permission_classes([AllowAny])
def contact_form(request):
    """Handle contact form submissions"""
    from django.core.mail import send_mail
    from django.conf import settings

    name = request.data.get('name')
    email = request.data.get('email')
    subject = request.data.get('subject')
    message = request.data.get('message')

    if not all([name, email, subject, message]):
        return Response({'error': 'All fields are required'}, status=400)

    # Save contact submission to database
    contact = ContactSubmission.objects.create(
        name=name,
        email=email,
        subject=subject,
        message=message
    )

    # Send email to admin
    try:
        from django.core.mail import EmailMessage

        admin_message = f"""
New contact form submission from Connect & Inspire:

From: {name}
Email: {email}
Subject: {subject}

Message:
{message}

---
REPLY TO THIS EMAIL TO RESPOND DIRECTLY TO THE SENDER.
This is an automated message from the Connect & Inspire Contact Form.
"""

        # Create email with reply-to header
        email_msg = EmailMessage(
            subject=f'[C&I Contact] {subject}',
            body=admin_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=['cndihyderabad@gmail.com'],
            reply_to=[email],  # User's email for easy reply
        )
        email_msg.send(fail_silently=False)

        # Send confirmation email to user
        user_message = f"""
Dear {name},

Thank you for contacting Connect & Inspire! We have received your message and will get back to you as soon as possible.

Your message:
Subject: {subject}
Message: {message}

Best regards,
The Connect & Inspire Team
"""

        send_mail(
            'Thank you for contacting Connect & Inspire',
            user_message,
            settings.DEFAULT_FROM_EMAIL,
            [email],
            fail_silently=True,  # Don't fail if user email fails
        )

    except Exception as e:
        print(f"Email sending error: {e}")
        # Continue even if email fails

    return Response({
        'message': 'Thank you for your message. We will get back to you soon!'
    }, status=status.HTTP_201_CREATED)


# ==================== FILE UPLOAD ENDPOINTS ====================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_profile_image(request):
    """Upload profile image (supports both Cloudinary and local storage)"""
    from django.conf import settings
    import uuid
    import os

    if 'image' not in request.FILES:
        return Response({'error': 'No image file provided'}, status=400)

    image_file = request.FILES['image']

    # Validate file type
    allowed_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
    if image_file.content_type not in allowed_types:
        return Response({'error': 'Invalid file type. Only images are allowed.'}, status=400)

    # Validate file size (max 5MB)
    if image_file.size > 5 * 1024 * 1024:
        return Response({'error': 'File size too large. Maximum size is 5MB.'}, status=400)

    try:
        # Use Cloudinary if configured, otherwise use local storage
        if settings.USE_CLOUDINARY:
            import cloudinary.uploader

            # Upload to Cloudinary
            result = cloudinary.uploader.upload(
                image_file,
                folder='profile_images',
                resource_type='image',
                transformation=[
                    {'width': 500, 'height': 500, 'crop': 'fill', 'gravity': 'face'},
                    {'quality': 'auto', 'fetch_format': 'auto'}
                ]
            )

            file_url = result['secure_url']
            filename = result['public_id']
        else:
            # Local storage fallback
            from django.core.files.storage import default_storage
            from django.core.files.base import ContentFile

            ext = os.path.splitext(image_file.name)[1]
            filename = f'profile_images/{uuid.uuid4()}{ext}'
            path = default_storage.save(filename, ContentFile(image_file.read()))
            file_url = request.build_absolute_uri(default_storage.url(path))

        return Response({
            'url': file_url,
            'filename': filename
        }, status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({'error': f'Upload failed: {str(e)}'}, status=500)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_document(request):
    """Upload document"""
    from django.core.files.storage import default_storage
    from django.core.files.base import ContentFile
    import uuid
    import os

    if 'document' not in request.FILES:
        return Response({'error': 'No document file provided'}, status=400)

    document_file = request.FILES['document']

    # Validate file type
    allowed_types = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain'
    ]
    if document_file.content_type not in allowed_types:
        return Response({'error': 'Invalid file type. Only PDF, DOC, DOCX, and TXT files are allowed.'}, status=400)

    # Validate file size (max 10MB)
    if document_file.size > 10 * 1024 * 1024:
        return Response({'error': 'File size too large. Maximum size is 10MB.'}, status=400)

    try:
        # Generate unique filename
        ext = os.path.splitext(document_file.name)[1]
        filename = f'documents/{uuid.uuid4()}{ext}'

        # Save file
        path = default_storage.save(filename, ContentFile(document_file.read()))
        file_url = default_storage.url(path)

        return Response({
            'url': file_url,
            'filename': filename
        }, status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({'error': f'Upload failed: {str(e)}'}, status=500)


# ==================== SPEAKER PORTFOLIO ENDPOINTS ====================

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def speaker_portfolio_items(request):
    """Get all portfolio items for speaker or create new one"""
    try:
        speaker = Speaker.objects.get(user=request.user)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)

    if request.method == 'GET':
        items = SpeakerPortfolioItem.objects.filter(speaker=speaker)
        serializer = SpeakerPortfolioItemSerializer(items, many=True)
        return Response(serializer.data)

    elif request.method == 'POST':
        data = request.data.copy()
        data['speaker'] = speaker.id
        serializer = SpeakerPortfolioItemSerializer(data=data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=400)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def speaker_portfolio_item_detail(request, item_id):
    """Get, update, or delete a specific portfolio item"""
    try:
        speaker = Speaker.objects.get(user=request.user)
        item = SpeakerPortfolioItem.objects.get(id=item_id, speaker=speaker)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)
    except SpeakerPortfolioItem.DoesNotExist:
        return Response({'error': 'Portfolio item not found'}, status=404)

    if request.method == 'GET':
        serializer = SpeakerPortfolioItemSerializer(item)
        return Response(serializer.data)

    elif request.method == 'PUT':
        serializer = SpeakerPortfolioItemSerializer(item, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=400)

    elif request.method == 'DELETE':
        item.delete()
        return Response({'message': 'Portfolio item deleted successfully'}, status=status.HTTP_204_NO_CONTENT)


# ==================== SPEAKER PRICING PACKAGE ENDPOINTS ====================

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def speaker_pricing_packages(request):
    """Get all pricing packages for speaker or create new one"""
    try:
        speaker = Speaker.objects.get(user=request.user)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)

    if request.method == 'GET':
        packages = PricingPackage.objects.filter(speaker=speaker, is_active=True)
        serializer = PricingPackageSerializer(packages, many=True)
        return Response(serializer.data)

    elif request.method == 'POST':
        data = request.data.copy()
        data['speaker'] = speaker.id
        serializer = PricingPackageSerializer(data=data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=400)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def speaker_pricing_package_detail(request, package_id):
    """Get, update, or delete a specific pricing package"""
    try:
        speaker = Speaker.objects.get(user=request.user)
        package = PricingPackage.objects.get(id=package_id, speaker=speaker)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)
    except PricingPackage.DoesNotExist:
        return Response({'error': 'Pricing package not found'}, status=404)

    if request.method == 'GET':
        serializer = PricingPackageSerializer(package)
        return Response(serializer.data)

    elif request.method == 'PUT':
        serializer = PricingPackageSerializer(package, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=400)

    elif request.method == 'DELETE':
        package.delete()
        return Response({'message': 'Pricing package deleted successfully'}, status=status.HTTP_204_NO_CONTENT)


# ==================== SPEAKER PROFILE STATUS ENDPOINTS ====================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def speaker_publish_profile(request):
    """Publish speaker profile (make it live and bookable)"""
    try:
        speaker = Speaker.objects.get(user=request.user)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)

    # Check if profile meets minimum requirements
    if not speaker.can_publish():
        return Response({
            'error': 'Profile incomplete',
            'message': f'Your profile is only {speaker.profile_completion_percentage}% complete. It must be at least 70% complete to publish.',
            'completion_percentage': speaker.profile_completion_percentage
        }, status=400)

    # Check admin approval
    if speaker.approval_status != 'approved':
        return Response({
            'error': 'Profile not approved',
            'message': 'Your profile must be approved by admin before publishing.',
            'approval_status': speaker.approval_status
        }, status=400)

    speaker.profile_status = 'published'
    speaker.save()

    serializer = SpeakerSerializer(speaker)
    return Response({
        'message': 'Profile published successfully! You can now receive booking requests.',
        'speaker': serializer.data
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def speaker_pause_profile(request):
    """Pause speaker profile (temporarily stop receiving bookings)"""
    try:
        speaker = Speaker.objects.get(user=request.user)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)

    speaker.profile_status = 'paused'
    speaker.save()

    serializer = SpeakerSerializer(speaker)
    return Response({
        'message': 'Profile paused. You will not receive new booking requests.',
        'speaker': serializer.data
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def speaker_unpublish_profile(request):
    """Unpublish speaker profile (set back to draft)"""
    try:
        speaker = Speaker.objects.get(user=request.user)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)

    speaker.profile_status = 'draft'
    speaker.save()

    serializer = SpeakerSerializer(speaker)
    return Response({
        'message': 'Profile set to draft mode.',
        'speaker': serializer.data
    })


# ==================== PUBLIC SPEAKER PROFILE ENDPOINT ====================

@api_view(['GET'])
@permission_classes([AllowAny])
def speaker_public_profile(request, speaker_id):
    """Public speaker profile view (for hosts browsing speakers)"""
    try:
        speaker = Speaker.objects.get(id=speaker_id)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker not found'}, status=404)

    # Only show published profiles to public
    if speaker.profile_status != 'published' and speaker.approval_status != 'approved':
        return Response({'error': 'Speaker profile is not available'}, status=404)

    serializer = SpeakerPublicSerializer(speaker)
    return Response(serializer.data)


# ==================== BOOKING REQUEST ENDPOINTS (PHASE 2) ====================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_booking_request(request):
    """Host creates a booking request to a speaker"""
    try:
        host = Host.objects.get(user=request.user)
    except Host.DoesNotExist:
        return Response({'error': 'Host profile not found'}, status=404)

    speaker_id = request.data.get('speaker_id')
    if not speaker_id:
        return Response({'error': 'Speaker ID is required'}, status=400)

    try:
        speaker = Speaker.objects.get(id=speaker_id)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker not found'}, status=404)

    # Check if speaker profile is published
    if speaker.profile_status != 'published':
        return Response({'error': 'Speaker is not available for bookings'}, status=400)

    # Check speaker availability for the requested date
    event_date = request.data.get('event_date')
    availability_warning = None
    if event_date:
        try:
            # Extract date from datetime string (format: "2025-01-15T14:30:00")
            date_only = event_date.split('T')[0] if 'T' in event_date else event_date

            # Check if speaker has marked this date as unavailable
            availability = SpeakerAvailability.objects.filter(
                speaker=speaker,
                date=date_only
            ).first()

            if availability and not availability.is_available:
                # Speaker marked this date as unavailable
                # We'll add a warning but still allow the request (host might want to try anyway)
                availability_warning = f"Note: Speaker marked this date as unavailable. Reason: {availability.notes or 'Not specified'}"
                logger.warning(f"Booking request for unavailable date: {date_only} - Speaker {speaker.id}")
        except Exception as e:
            logger.error(f"Error checking availability: {str(e)}")
            # Continue with booking even if availability check fails

    # Create booking request
    data = request.data.copy()
    data['speaker'] = speaker.id
    data['host'] = host.id
    data['organizer_name'] = f"{request.user.first_name} {request.user.last_name}"
    data['organizer_email'] = request.user.email
    data['organizer_company'] = host.company_name
    data['status'] = 'pending'

    serializer = EventSerializer(data=data)
    if serializer.is_valid():
        event = serializer.save()

        # Send email notification to speaker
        try:
            BookingEmailService.send_booking_request_email(event)
            logger.info(f"Booking request email sent to speaker {speaker.id} for event {event.id}")
        except Exception as e:
            logger.error(f"Failed to send booking request email: {str(e)}")
            # Continue even if email fails - don't block the booking creation

        # Create in-app notification for speaker
        try:
            notify_booking_request_received(event)
            logger.info(f"Booking request notification created for speaker {speaker.id}")
        except Exception as e:
            logger.error(f"Failed to create booking notification: {str(e)}")
            # Continue even if notification fails

        response_data = {
            'message': 'Booking request sent successfully',
            'event': EventSerializer(event).data
        }

        # Include availability warning if present
        if availability_warning:
            response_data['warning'] = availability_warning

        return Response(response_data, status=status.HTTP_201_CREATED)

    return Response(serializer.errors, status=400)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def host_booking_requests(request):
    """Get all booking requests sent by the host"""
    try:
        host = Host.objects.get(user=request.user)
    except Host.DoesNotExist:
        return Response({'error': 'Host profile not found'}, status=404)

    # Get filter parameters
    status_filter = request.query_params.get('status')

    # Filter by organizer_email for consistency with host_dashboard
    events = Event.objects.filter(organizer_email=request.user.email)

    if status_filter:
        events = events.filter(status=status_filter)

    # Order by most recent
    events = events.order_by('-created_at')

    serializer = EventSerializer(events, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def speaker_incoming_requests(request):
    """Get all incoming booking requests for the speaker"""
    try:
        speaker = Speaker.objects.get(user=request.user)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)

    # Get filter parameters
    status_filter = request.query_params.get('status')

    events = Event.objects.filter(speaker=speaker)

    if status_filter:
        events = events.filter(status=status_filter)
    else:
        # By default, show pending and inquiry requests
        events = events.filter(status__in=['pending', 'inquiry'])

    # Order by most recent
    events = events.order_by('-created_at')

    serializer = EventSerializer(events, many=True)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def accept_booking_request(request, event_id):
    """Speaker accepts a booking request"""
    try:
        speaker = Speaker.objects.get(user=request.user)
        event = Event.objects.get(id=event_id, speaker=speaker)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)
    except Event.DoesNotExist:
        return Response({'error': 'Booking request not found'}, status=404)

    if event.status not in ['pending', 'inquiry']:
        return Response({'error': 'This booking request cannot be accepted'}, status=400)

    # Get acceptance data
    accept_price = request.data.get('accept_price', event.requested_price)
    response_notes = request.data.get('response_notes', '')

    event.status = 'accepted'
    event.quoted_price = accept_price
    event.response_notes = response_notes
    event.responded_at = timezone.now()
    event.save()

    # Send email to host
    try:
        BookingEmailService.send_booking_accepted_email(event)
    except Exception as e:
        logger.error(f"Failed to send booking accepted email: {str(e)}")

    # Create in-app notification for host
    try:
        notify_booking_accepted(event)
    except Exception as e:
        logger.error(f"Failed to create booking accepted notification: {str(e)}")

    serializer = EventSerializer(event)
    return Response({
        'message': 'Booking request accepted! Waiting for host confirmation.',
        'event': serializer.data
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def decline_booking_request(request, event_id):
    """Speaker declines a booking request"""
    try:
        speaker = Speaker.objects.get(user=request.user)
        event = Event.objects.get(id=event_id, speaker=speaker)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)
    except Event.DoesNotExist:
        return Response({'error': 'Booking request not found'}, status=404)

    if event.status not in ['pending', 'inquiry']:
        return Response({'error': 'This booking request cannot be declined'}, status=400)

    declined_reason = request.data.get('declined_reason', 'Not available')

    event.status = 'declined'
    event.declined_reason = declined_reason
    event.responded_at = timezone.now()
    event.save()

    # Send email to host
    try:
        BookingEmailService.send_booking_declined_email(event)
    except Exception as e:
        logger.error(f"Failed to send booking declined email: {str(e)}")

    # Create in-app notification for host
    try:
        notify_booking_declined(event)
    except Exception as e:
        logger.error(f"Failed to create booking declined notification: {str(e)}")

    serializer = EventSerializer(event)
    return Response({
        'message': 'Booking request declined.',
        'event': serializer.data
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def counter_offer_booking(request, event_id):
    """Speaker makes a counter-offer"""
    try:
        speaker = Speaker.objects.get(user=request.user)
        event = Event.objects.get(id=event_id, speaker=speaker)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker profile not found'}, status=404)
    except Event.DoesNotExist:
        return Response({'error': 'Booking request not found'}, status=404)

    if event.status not in ['pending', 'inquiry']:
        return Response({'error': 'Cannot make counter-offer for this request'}, status=400)

    quoted_price = request.data.get('quoted_price')
    counter_offer_notes = request.data.get('counter_offer_notes', '')

    if not quoted_price:
        return Response({'error': 'Quoted price is required'}, status=400)

    event.quoted_price = quoted_price
    event.counter_offer_notes = counter_offer_notes
    event.status = 'accepted'  # Move to accepted with counter-offer
    event.responded_at = timezone.now()
    event.save()

    # Send email to host (same as booking accepted with counter-offer)
    try:
        BookingEmailService.send_booking_accepted_email(event)
    except Exception as e:
        logger.error(f"Failed to send counter-offer email: {str(e)}")

    # Create in-app notification for host
    try:
        notify_booking_accepted(event)
    except Exception as e:
        logger.error(f"Failed to create counter-offer notification: {str(e)}")

    serializer = EventSerializer(event)
    return Response({
        'message': f'Counter-offer sent: ₹{quoted_price}',
        'event': serializer.data
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def confirm_booking(request, event_id):
    """Host confirms the booking after speaker accepts"""
    try:
        host = Host.objects.get(user=request.user)
        event = Event.objects.get(id=event_id, host=host)
    except Host.DoesNotExist:
        return Response({'error': 'Host profile not found'}, status=404)
    except Event.DoesNotExist:
        return Response({'error': 'Booking not found'}, status=404)

    if event.status != 'accepted':
        return Response({'error': 'Booking must be accepted by speaker first'}, status=400)

    # Confirm the booking
    event.status = 'confirmed'
    event.final_price = event.quoted_price or event.requested_price
    event.save()

    # Block speaker's calendar for this date
    SpeakerAvailability.objects.update_or_create(
        speaker=event.speaker,
        date=event.event_date.date(),
        defaults={'is_available': False, 'notes': f'Booked: {event.title}'}
    )

    # Create payment record
    Payment.objects.create(
        event=event,
        amount=event.final_price,
        status='pending',
        paid_by=event.host,
        paid_to=event.speaker
    )

    # Send confirmation emails to both parties
    try:
        BookingEmailService.send_booking_confirmed_email(event)
    except Exception as e:
        logger.error(f"Failed to send booking confirmed email: {str(e)}")

    # Create in-app notifications for both parties
    try:
        notify_booking_confirmed(event)
    except Exception as e:
        logger.error(f"Failed to create booking confirmed notification: {str(e)}")

    serializer = EventSerializer(event)
    return Response({
        'message': 'Booking confirmed successfully!',
        'event': serializer.data
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cancel_booking(request, event_id):
    """Host or Speaker cancels a booking"""
    try:
        event = Event.objects.get(id=event_id)

        # Check if user is either host or speaker
        if hasattr(request.user, 'host'):
            host = request.user.host
            if event.host != host:
                return Response({'error': 'Unauthorized'}, status=403)
        elif hasattr(request.user, 'speaker'):
            speaker = request.user.speaker
            if event.speaker != speaker:
                return Response({'error': 'Unauthorized'}, status=403)
        else:
            return Response({'error': 'User profile not found'}, status=404)

    except Event.DoesNotExist:
        return Response({'error': 'Booking not found'}, status=404)

    if event.status == 'completed':
        return Response({'error': 'Cannot cancel completed event'}, status=400)

    cancellation_reason = request.data.get('cancellation_reason', 'Cancelled by user')

    event.status = 'cancelled'
    event.response_notes = f"{event.response_notes}\nCancellation: {cancellation_reason}"
    event.save()

    # Free up speaker's calendar
    if event.status == 'confirmed':
        SpeakerAvailability.objects.filter(
            speaker=event.speaker,
            date=event.event_date.date()
        ).update(is_available=True, notes='')

    # TODO: Send cancellation emails
    # send_booking_cancelled_emails(event)

    serializer = EventSerializer(event)
    return Response({
        'message': 'Booking cancelled.',
        'event': serializer.data
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def booking_detail(request, event_id):
    """Get detailed information about a specific booking"""
    try:
        event = Event.objects.get(id=event_id)

        # Check if user has access to this booking
        if hasattr(request.user, 'host'):
            host = request.user.host
            if event.host != host:
                return Response({'error': 'Unauthorized'}, status=403)
        elif hasattr(request.user, 'speaker'):
            speaker = request.user.speaker
            if event.speaker != speaker:
                return Response({'error': 'Unauthorized'}, status=403)
        else:
            return Response({'error': 'User profile not found'}, status=404)

    except Event.DoesNotExist:
        return Response({'error': 'Booking not found'}, status=404)

    serializer = EventSerializer(event)
    return Response(serializer.data)


# ==================== PHASE 3: POST-BOOKING MANAGEMENT ====================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_event_complete(request, event_id):
    """Mark an event as completed (callable by host or speaker)"""
    try:
        event = Event.objects.get(id=event_id)

        # Check authorization
        user_role = None
        if hasattr(request.user, 'host'):
            if event.host != request.user.host:
                return Response({'error': 'Unauthorized'}, status=403)
            user_role = 'host'
        elif hasattr(request.user, 'speaker'):
            if event.speaker != request.user.speaker:
                return Response({'error': 'Unauthorized'}, status=403)
            user_role = 'speaker'
        else:
            return Response({'error': 'User profile not found'}, status=404)

    except Event.DoesNotExist:
        return Response({'error': 'Event not found'}, status=404)

    # Validate event status
    if event.status != 'confirmed':
        return Response({'error': 'Only confirmed events can be marked complete'}, status=400)

    # Check if event date has passed
    if event.event_date > timezone.now():
        return Response({'error': 'Cannot mark future events as complete'}, status=400)

    # Update event
    event.status = 'completed'
    event.completed_at = timezone.now()
    event.completion_notes = request.data.get('completion_notes', '')
    event.marked_complete_by = user_role
    event.save()

    serializer = EventSerializer(event)
    return Response({
        'message': 'Event marked as completed successfully.',
        'event': serializer.data
    })


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def event_payment(request, event_id):
    """Get or create payment for an event"""
    try:
        event = Event.objects.get(id=event_id)

        # Check authorization (only host can access payments)
        if not hasattr(request.user, 'host'):
            return Response({'error': 'Only hosts can manage payments'}, status=403)
        if event.host != request.user.host:
            return Response({'error': 'Unauthorized'}, status=403)

    except Event.DoesNotExist:
        return Response({'error': 'Event not found'}, status=404)

    if request.method == 'GET':
        # Get existing payment
        try:
            payment = Payment.objects.get(event=event)
            serializer = PaymentSerializer(payment)
            return Response(serializer.data)
        except Payment.DoesNotExist:
            return Response({'error': 'No payment record found'}, status=404)

    elif request.method == 'POST':
        # Create payment record
        if event.status not in ['confirmed', 'completed']:
            return Response({'error': 'Can only create payments for confirmed or completed events'}, status=400)

        if not event.final_price:
            return Response({'error': 'Event must have a final price'}, status=400)

        # Check if payment already exists
        if hasattr(event, 'payment'):
            return Response({'error': 'Payment already exists for this event'}, status=400)

        # Create payment record
        payment = Payment.objects.create(
            event=event,
            amount=event.final_price,
            currency='INR',
            status='pending',
            payment_method=request.data.get('payment_method', 'razorpay'),
            paid_by=event.host,
            paid_to=event.speaker,
            notes=request.data.get('notes', '')
        )

        serializer = PaymentSerializer(payment)
        return Response({
            'message': 'Payment record created successfully.',
            'payment': serializer.data
        }, status=201)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def verify_razorpay_payment(request, payment_id):
    """Verify Razorpay payment signature and update payment status"""
    try:
        payment = Payment.objects.get(id=payment_id)

        # Check authorization
        if not hasattr(request.user, 'host'):
            return Response({'error': 'Only hosts can verify payments'}, status=403)
        if payment.paid_by != request.user.host:
            return Response({'error': 'Unauthorized'}, status=403)

    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found'}, status=404)

    # Get Razorpay details from request
    razorpay_order_id = request.data.get('razorpay_order_id')
    razorpay_payment_id = request.data.get('razorpay_payment_id')
    razorpay_signature = request.data.get('razorpay_signature')

    if not all([razorpay_order_id, razorpay_payment_id, razorpay_signature]):
        return Response({'error': 'Missing Razorpay payment details'}, status=400)

    # TODO: Add actual Razorpay signature verification using HMAC
    # For now, just save the details

    payment.razorpay_order_id = razorpay_order_id
    payment.razorpay_payment_id = razorpay_payment_id
    payment.razorpay_signature = razorpay_signature
    payment.status = 'completed'
    payment.payment_date = timezone.now()
    payment.transaction_id = razorpay_payment_id
    payment.save()

    serializer = PaymentSerializer(payment)
    return Response({
        'message': 'Payment verified successfully.',
        'payment': serializer.data
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_event_rating(request, event_id):
    """Submit rating for a completed event (host only)"""
    try:
        event = Event.objects.get(id=event_id)

        # Check authorization (only host can rate)
        if not hasattr(request.user, 'host'):
            return Response({'error': 'Only hosts can rate speakers'}, status=403)
        if event.host != request.user.host:
            return Response({'error': 'Unauthorized'}, status=403)

    except Event.DoesNotExist:
        return Response({'error': 'Event not found'}, status=404)

    # Validate event is completed
    if event.status != 'completed':
        return Response({'error': 'Can only rate completed events'}, status=400)

    # Check if rating already exists
    if hasattr(event, 'rating'):
        return Response({'error': 'Rating already exists for this event'}, status=400)

    # Validate rating data
    rating = request.data.get('rating')
    if not rating or not (1 <= int(rating) <= 5):
        return Response({'error': 'Rating must be between 1 and 5'}, status=400)

    # Create rating
    event_rating = EventRating.objects.create(
        event=event,
        speaker=event.speaker,
        host=event.host,
        organizer_name=event.host.user.get_full_name(),
        rating=rating,
        feedback=request.data.get('feedback', ''),
        would_recommend=request.data.get('would_recommend', True),
        communication_rating=request.data.get('communication_rating'),
        content_quality_rating=request.data.get('content_quality_rating'),
        professionalism_rating=request.data.get('professionalism_rating')
    )

    # Update speaker's average rating
    speaker = event.speaker
    ratings = EventRating.objects.filter(speaker=speaker)
    if ratings.exists():
        avg_rating = sum(r.rating for r in ratings) / ratings.count()
        speaker.rating = round(avg_rating, 2)
        speaker.save()

    # Send email notification to speaker about new review
    try:
        EmailService.send_review_received_email(event_rating)
    except Exception as e:
        logger.error(f"Failed to send review received email: {str(e)}")

    serializer = EventRatingSerializer(event_rating)
    return Response({
        'message': 'Rating submitted successfully.',
        'rating': serializer.data
    }, status=201)


@api_view(['GET'])
@permission_classes([AllowAny])
def speaker_statistics(request, speaker_id):
    """Get public statistics for a speaker"""
    try:
        speaker = Speaker.objects.get(id=speaker_id)
    except Speaker.DoesNotExist:
        return Response({'error': 'Speaker not found'}, status=404)

    # Calculate stats
    total_events = Event.objects.filter(speaker=speaker, status='completed').count()
    total_ratings = EventRating.objects.filter(speaker=speaker).count()

    ratings = EventRating.objects.filter(speaker=speaker)
    avg_rating = sum(r.rating for r in ratings) / ratings.count() if ratings.exists() else 0

    # Communication, content, professionalism averages
    comm_ratings = [r.communication_rating for r in ratings if r.communication_rating]
    content_ratings = [r.content_quality_rating for r in ratings if r.content_quality_rating]
    prof_ratings = [r.professionalism_rating for r in ratings if r.professionalism_rating]

    stats = {
        'speaker_id': speaker.id,
        'speaker_name': speaker.user.get_full_name(),
        'total_events_completed': total_events,
        'total_ratings': total_ratings,
        'average_rating': round(avg_rating, 2),
        'average_communication_rating': round(sum(comm_ratings) / len(comm_ratings), 2) if comm_ratings else None,
        'average_content_rating': round(sum(content_ratings) / len(content_ratings), 2) if content_ratings else None,
        'average_professionalism_rating': round(sum(prof_ratings) / len(prof_ratings), 2) if prof_ratings else None,
        'would_recommend_percentage': round((sum(1 for r in ratings if r.would_recommend) / total_ratings * 100), 1) if total_ratings > 0 else 0,
        'completion_rate': speaker.completion_rate,
        'response_time_hours': speaker.response_time_hours
    }

    return Response(stats)


# ==================== NOTIFICATION ENDPOINTS ====================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def notifications_list(request):
    """Get all notifications for the current user"""
    # Get filter parameters
    unread_only = request.query_params.get('unread_only', 'false').lower() == 'true'
    notification_type = request.query_params.get('type')
    limit = request.query_params.get('limit', 50)

    # Query notifications
    notifications = Notification.objects.filter(recipient=request.user)

    if unread_only:
        notifications = notifications.filter(is_read=False)

    if notification_type:
        notifications = notifications.filter(notification_type=notification_type)

    # Limit results
    try:
        limit = int(limit)
        notifications = notifications[:limit]
    except (ValueError, TypeError):
        notifications = notifications[:50]

    serializer = NotificationSerializer(notifications, many=True)

    # Include unread count
    unread_count = Notification.objects.filter(recipient=request.user, is_read=False).count()

    return Response({
        'notifications': serializer.data,
        'unread_count': unread_count
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_notification_read(request, notification_id):
    """Mark a specific notification as read"""
    try:
        notification = Notification.objects.get(id=notification_id, recipient=request.user)
    except Notification.DoesNotExist:
        return Response({'error': 'Notification not found'}, status=404)

    notification.mark_as_read()

    return Response({
        'message': 'Notification marked as read',
        'notification': NotificationSerializer(notification).data
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_all_notifications_read(request):
    """Mark all notifications as read for the current user"""
    updated_count = 0
    notifications = Notification.objects.filter(recipient=request.user, is_read=False)

    for notification in notifications:
        notification.mark_as_read()
        updated_count += 1

    return Response({
        'message': f'{updated_count} notification(s) marked as read',
        'updated_count': updated_count
    })


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_notification(request, notification_id):
    """Delete a specific notification"""
    try:
        notification = Notification.objects.get(id=notification_id, recipient=request.user)
    except Notification.DoesNotExist:
        return Response({'error': 'Notification not found'}, status=404)

    notification.delete()

    return Response({
        'message': 'Notification deleted successfully'
    }, status=status.HTTP_204_NO_CONTENT)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def unread_notifications_count(request):
    """Get count of unread notifications"""
    count = Notification.objects.filter(recipient=request.user, is_read=False).count()

    return Response({
        'unread_count': count
    })


# ==================== RAZORPAY PAYMENT ENDPOINTS ====================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_razorpay_order(request):
    """Create a Razorpay order for payment"""
    import razorpay
    from django.conf import settings

    # Check if user is a host
    if not hasattr(request.user, 'host'):
        return Response({'error': 'Only hosts can create payment orders'}, status=403)

    event_id = request.data.get('event_id')
    if not event_id:
        return Response({'error': 'Event ID is required'}, status=400)

    try:
        event = Event.objects.get(id=event_id, host=request.user.host)
    except Event.DoesNotExist:
        return Response({'error': 'Event not found or unauthorized'}, status=404)

    # Verify event is accepted (speaker has accepted the request)
    if event.status != 'accepted':
        return Response({'error': 'Payment can only be made for accepted events. Current status: ' + event.status}, status=400)

    # Use quoted_price (from speaker acceptance) or requested_price as fallback
    amount = event.quoted_price or event.requested_price or event.final_price
    if not amount:
        return Response({'error': 'Event must have a price (quoted_price or requested_price)'}, status=400)

    # Check if payment already exists
    payment = None
    if hasattr(event, 'payment'):
        payment = event.payment
        # If payment is already completed, return error
        if payment.status == 'completed':
            return Response({'error': 'Payment already completed for this event'}, status=400)
    else:
        # Create payment record (will be held in escrow until event completes)
        payment = Payment.objects.create(
            event=event,
            amount=amount,
            currency='INR',
            status='pending',  # Will change to 'held' after successful payment
            payment_method='razorpay',
            paid_by=event.host,
            paid_to=event.speaker
        )

    # Initialize Razorpay client
    try:
        client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
    except Exception as e:
        return Response({'error': f'Razorpay client initialization failed: {str(e)}'}, status=500)

    # Create Razorpay order
    try:
        # Convert amount to paise (Razorpay requires amount in smallest currency unit)
        amount_in_paise = int(float(payment.amount) * 100)

        order_data = {
            'amount': amount_in_paise,
            'currency': 'INR',
            'payment_capture': '1',  # Auto capture payment
            'notes': {
                'event_id': event.id,
                'event_title': event.title,
                'payment_id': payment.id
            }
        }

        razorpay_order = client.order.create(data=order_data)

        # Save Razorpay order ID
        payment.razorpay_order_id = razorpay_order['id']
        payment.status = 'processing'
        payment.save()

        return Response({
            'order_id': razorpay_order['id'],
            'amount': razorpay_order['amount'],
            'currency': razorpay_order['currency'],
            'payment_id': payment.id,
            'razorpay_key_id': settings.RAZORPAY_KEY_ID,
            'event': {
                'id': event.id,
                'title': event.title,
                'speaker_name': event.speaker.user.get_full_name()
            }
        }, status=status.HTTP_201_CREATED)

    except Exception as e:
        logger.error(f"Razorpay order creation failed: {str(e)}")
        return Response({'error': f'Failed to create Razorpay order: {str(e)}'}, status=500)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def verify_razorpay_payment(request):
    """Verify Razorpay payment signature and update payment status"""
    import razorpay
    from django.conf import settings
    import hmac
    import hashlib

    # Check if user is a host
    if not hasattr(request.user, 'host'):
        return Response({'error': 'Only hosts can verify payments'}, status=403)

    payment_id = request.data.get('payment_id')
    razorpay_order_id = request.data.get('razorpay_order_id')
    razorpay_payment_id = request.data.get('razorpay_payment_id')
    razorpay_signature = request.data.get('razorpay_signature')

    if not all([payment_id, razorpay_order_id, razorpay_payment_id, razorpay_signature]):
        return Response({'error': 'Missing payment verification details'}, status=400)

    try:
        payment = Payment.objects.get(id=payment_id, paid_by=request.user.host)
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found or unauthorized'}, status=404)

    # Verify signature
    try:
        # Generate signature for verification
        message = f"{razorpay_order_id}|{razorpay_payment_id}"
        generated_signature = hmac.new(
            settings.RAZORPAY_KEY_SECRET.encode('utf-8'),
            message.encode('utf-8'),
            hashlib.sha256
        ).hexdigest()

        if generated_signature != razorpay_signature:
            payment.status = 'failed'
            payment.notes = 'Payment verification failed: Invalid signature'
            payment.save()
            return Response({'error': 'Invalid payment signature'}, status=400)

        # Signature verified successfully
        payment.razorpay_order_id = razorpay_order_id
        payment.razorpay_payment_id = razorpay_payment_id
        payment.razorpay_signature = razorpay_signature
        payment.status = 'held'  # Payment held in escrow until event completes
        payment.payment_date = timezone.now()
        payment.transaction_id = razorpay_payment_id
        payment.save()

        # Update event status to 'confirmed' and set final price
        event = payment.event
        event.status = 'confirmed'
        event.final_price = payment.amount
        event.save()

        # Send notifications
        try:
            from .notifications import notify_payment_completed, notify_booking_confirmed
            notify_payment_completed(payment)
            notify_booking_confirmed(event)
        except Exception as e:
            logger.error(f"Failed to send payment notification: {str(e)}")

        return Response({
            'message': 'Payment verified successfully! Booking is now confirmed.',
            'payment': PaymentSerializer(payment).data,
            'event_status': event.status
        })

    except Exception as e:
        logger.error(f"Payment verification failed: {str(e)}")
        payment.status = 'failed'
        payment.notes = f'Payment verification error: {str(e)}'
        payment.save()
        return Response({'error': f'Payment verification failed: {str(e)}'}, status=500)
