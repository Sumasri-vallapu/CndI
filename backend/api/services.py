from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.conf import settings
from django.utils import timezone
from .models import OTPVerification
import logging

logger = logging.getLogger(__name__)

class EmailService:
    """Service class for sending emails"""
    
    @staticmethod
    def send_otp_email(email, purpose, user_context=None):
        """
        Send OTP email to user
        
        Args:
            email (str): Recipient email address
            purpose (str): Purpose of OTP (signup_host, signup_speaker, forgot_password)
            user_context (dict): Additional context for personalization
            
        Returns:
            tuple: (success: bool, otp_instance: OTPVerification or None, message: str)
        """
        try:
            # Remove any existing unverified OTP for this email and purpose
            OTPVerification.objects.filter(
                email=email, 
                purpose=purpose, 
                is_verified=False
            ).delete()
            
            # Create new OTP
            otp_instance = OTPVerification.objects.create(
                email=email,
                purpose=purpose
            )

            # Debug logging
            logger.info(f"Created OTP for {email} - Code: {otp_instance.otp_code}, Purpose: {purpose}")

            # Prepare email context
            email_context = {
                'OTP': otp_instance.otp_code,
                'SUPPORT_EMAIL': settings.EMAIL_HOST_USER,
                'purpose': purpose,
                'user_type': 'Host' if 'host' in purpose else 'Speaker/Guest',
                'first_name': user_context.get('first_name', '') if user_context else '',
                'expires_minutes': 10
            }
            
            # Render email template
            html_message = render_to_string('emails/otp_email.html', email_context)
            
            # Determine subject based on purpose
            subject_map = {
                'signup_host': 'Complete Your Host Registration',
                'signup_speaker': 'Complete Your Speaker Registration', 
                'forgot_password': 'Reset Your Password'
            }
            subject = subject_map.get(purpose, 'Your Verification Code')
            
            # Send email
            send_mail(
                subject=subject,
                message=f'Your verification code is: {otp_instance.otp_code}',
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                html_message=html_message,
                fail_silently=False,
            )
            
            logger.info(f"OTP email sent successfully to {email} for {purpose}")
            return True, otp_instance, "OTP sent successfully"
            
        except Exception as e:
            logger.error(f"Failed to send OTP email to {email}: {str(e)}")
            return False, None, f"Failed to send email: {str(e)}"
    
    @staticmethod
    def verify_otp(email, otp_code, purpose):
        """
        Verify OTP code

        Args:
            email (str): Email address
            otp_code (str): OTP code to verify
            purpose (str): Purpose of OTP

        Returns:
            tuple: (success: bool, message: str, otp_instance: OTPVerification or None)
        """
        try:
            # Debug logging
            logger.info(f"Attempting to verify OTP - Email: {email}, Code: {otp_code}, Purpose: {purpose}")

            # Find the OTP instance
            otp_instance = OTPVerification.objects.filter(
                email=email,
                purpose=purpose,
                is_verified=False
            ).first()

            if not otp_instance:
                logger.warning(f"No OTP found for {email} with purpose {purpose}")
                # Check if any OTP exists for this email
                all_otps = OTPVerification.objects.filter(email=email)
                logger.info(f"All OTPs for {email}: {[(o.purpose, o.otp_code, o.is_verified) for o in all_otps]}")
                return False, "No valid OTP found for this email", None

            # Debug log the found OTP
            logger.info(f"Found OTP - Code: {otp_instance.otp_code}, Expected: {otp_code}, Match: {otp_instance.otp_code == otp_code}")

            # Check if expired
            if otp_instance.is_expired():
                logger.warning(f"OTP expired for {email}")
                return False, "OTP has expired. Please request a new one", otp_instance

            # Check max attempts
            if otp_instance.attempts >= otp_instance.max_attempts:
                logger.warning(f"Max attempts exceeded for {email}")
                return False, "Maximum verification attempts exceeded. Please request a new OTP", otp_instance

            # Verify OTP code (convert both to string and strip whitespace)
            stored_otp = str(otp_instance.otp_code).strip()
            provided_otp = str(otp_code).strip()

            if stored_otp != provided_otp:
                logger.warning(f"OTP mismatch - Stored: '{stored_otp}', Provided: '{provided_otp}'")
                otp_instance.increment_attempts()
                remaining_attempts = otp_instance.max_attempts - otp_instance.attempts
                if remaining_attempts > 0:
                    return False, f"Invalid OTP code. {remaining_attempts} attempts remaining", otp_instance
                else:
                    return False, "Invalid OTP code. Maximum attempts exceeded", otp_instance

            # OTP is valid
            otp_instance.is_verified = True
            otp_instance.save()

            logger.info(f"OTP verified successfully for {email} - {purpose}")
            return True, "OTP verified successfully", otp_instance

        except Exception as e:
            logger.error(f"Error verifying OTP for {email}: {str(e)}")
            return False, f"Verification error: {str(e)}", None
    
    @staticmethod
    def resend_otp(email, purpose, user_context=None):
        """
        Resend OTP (creates a new one and invalidates old ones)
        
        Args:
            email (str): Email address
            purpose (str): Purpose of OTP
            user_context (dict): Additional context for personalization
            
        Returns:
            tuple: (success: bool, message: str)
        """
        # Check if too many recent attempts
        recent_otps = OTPVerification.objects.filter(
            email=email,
            purpose=purpose,
            created_at__gte=timezone.now() - timezone.timedelta(minutes=1)
        ).count()
        
        if recent_otps >= 3:
            return False, "Too many OTP requests. Please wait before requesting again"
        
        # Send new OTP (this will automatically remove old ones)
        success, otp_instance, message = EmailService.send_otp_email(email, purpose, user_context)
        return success, message


class UserService:
    """Service class for user management during signup process"""

    @staticmethod
    def get_purpose_for_user_type(user_type):
        """Convert user_type to OTP purpose"""
        if user_type == 'host':
            return 'signup_host'
        elif user_type in ['speaker', 'guest']:
            return 'signup_speaker'
        else:
            raise ValueError(f"Invalid user_type: {user_type}")


class BookingEmailService:
    """Service class for booking-related emails with calendar invites"""

    @staticmethod
    def generate_calendar_invite(event):
        """
        Generate an .ics calendar invite file for a booking request

        Args:
            event: Event model instance

        Returns:
            bytes: .ics file content
        """
        from icalendar import Calendar, Event as ICalEvent
        from datetime import timedelta
        import pytz

        cal = Calendar()
        cal.add('prodid', '-//Connect & Inspire//Booking System//EN')
        cal.add('version', '2.0')
        cal.add('calscale', 'GREGORIAN')
        cal.add('method', 'REQUEST')

        ical_event = ICalEvent()

        # Event details
        ical_event.add('summary', event.title)
        ical_event.add('description', f"{event.description}\n\nOrganizer: {event.organizer_name} ({event.organizer_company})\nAudience: {event.audience} (~{event.audience_size} people)")
        ical_event.add('location', event.location)

        # Convert event_date to timezone-aware datetime if needed
        if timezone.is_naive(event.event_date):
            tz = pytz.timezone(settings.TIME_ZONE)
            start_time = tz.localize(event.event_date)
        else:
            start_time = event.event_date

        end_time = start_time + timedelta(minutes=event.duration_minutes)

        ical_event.add('dtstart', start_time)
        ical_event.add('dtend', end_time)
        ical_event.add('dtstamp', timezone.now())

        # Organizer and attendee
        ical_event.add('organizer', f'MAILTO:{event.organizer_email}')
        ical_event.add('attendee', f'MAILTO:{event.speaker.user.email}')

        # Status and other properties
        ical_event.add('status', 'TENTATIVE')
        ical_event.add('sequence', 0)
        ical_event.add('priority', 5)

        # Add unique ID
        ical_event['uid'] = f'event-{event.id}@connectandinspire.in'

        cal.add_component(ical_event)

        return cal.to_ical()

    @staticmethod
    def send_booking_request_email(event):
        """
        Send email notification to speaker about new booking request

        Args:
            event: Event model instance

        Returns:
            bool: True if email sent successfully, False otherwise
        """
        from django.core.mail import EmailMessage

        try:
            # Prepare context for email template
            context = {
                'speaker_name': event.speaker.user.get_full_name() or event.speaker.user.first_name,
                'event_title': event.title,
                'event_type': event.get_event_type_display(),
                'event_date': event.event_date.strftime('%A, %B %d, %Y'),
                'event_time': event.event_date.strftime('%I:%M %p'),
                'duration': event.duration_minutes,
                'location': event.location,
                'audience': event.audience,
                'audience_size': event.audience_size,
                'budget_min': event.budget_min,
                'budget_max': event.budget_max,
                'description': event.description,
                'requirements': event.requirements,
                'organizer_name': event.organizer_name,
                'organizer_email': event.organizer_email,
                'organizer_company': event.organizer_company,
                'organizer_phone': event.organizer_phone,
                'dashboard_url': getattr(settings, 'FRONTEND_URL', 'https://connectandinspire.in') + '/speaker/dashboard'
            }

            # Render HTML email
            html_content = render_to_string('emails/booking_request.html', context)

            # Create email
            subject = f'New Speaking Request: {event.title}'
            from_email = settings.DEFAULT_FROM_EMAIL
            recipient_list = [event.speaker.user.email]

            email = EmailMessage(
                subject=subject,
                body=html_content,
                from_email=from_email,
                to=recipient_list,
            )
            email.content_subtype = 'html'  # Set email to HTML

            # Generate and attach calendar invite
            try:
                calendar_invite = BookingEmailService.generate_calendar_invite(event)
                email.attach(
                    f'event-{event.id}.ics',
                    calendar_invite,
                    'text/calendar; method=REQUEST'
                )
            except Exception as cal_error:
                logger.error(f"Error generating calendar invite: {str(cal_error)}")
                # Continue without calendar invite if generation fails

            # Send email
            email.send(fail_silently=False)

            logger.info(f"Booking request email sent to {event.speaker.user.email} for event {event.id}")
            return True

        except Exception as e:
            logger.error(f"Error sending booking request email: {str(e)}")
            import traceback
            traceback.print_exc()
            return False

    @staticmethod
    def send_booking_accepted_email(event):
        """Send email to host when speaker accepts booking request"""
        from django.core.mail import EmailMessage

        try:
            context = {
                'host_name': event.host.user.get_full_name() or event.host.user.first_name,
                'speaker_name': event.speaker.user.get_full_name() or event.speaker.user.first_name,
                'event_title': event.title,
                'event_date': event.event_date.strftime('%A, %B %d, %Y at %I:%M %p'),
                'duration_minutes': event.duration_minutes,
                'location': event.location,
                'quoted_price': event.quoted_price,
                'counter_offer_notes': event.counter_offer_notes,
                'dashboard_url': getattr(settings, 'FRONTEND_URL', 'https://connectandinspire.in') + '/host/booking-requests',
                'base_url': getattr(settings, 'FRONTEND_URL', 'https://connectandinspire.in'),
            }

            html_content = render_to_string('emails/booking_accepted.html', context)

            email = EmailMessage(
                subject=f'Booking Accepted: {event.title}',
                body=html_content,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[event.host.user.email],
            )
            email.content_subtype = 'html'
            email.send(fail_silently=False)

            logger.info(f"Booking accepted email sent to {event.host.user.email}")
            return True

        except Exception as e:
            logger.error(f"Error sending booking accepted email: {str(e)}")
            return False

    @staticmethod
    def send_booking_declined_email(event):
        """Send email to host when speaker declines booking request"""
        from django.core.mail import EmailMessage

        try:
            context = {
                'host_name': event.host.user.get_full_name() or event.host.user.first_name,
                'speaker_name': event.speaker.user.get_full_name() or event.speaker.user.first_name,
                'event_title': event.title,
                'event_date': event.event_date.strftime('%A, %B %d, %Y at %I:%M %p'),
                'location': event.location,
                'declined_reason': event.declined_reason,
                'find_speaker_url': getattr(settings, 'FRONTEND_URL', 'https://connectandinspire.in') + '/find-speaker',
                'dashboard_url': getattr(settings, 'FRONTEND_URL', 'https://connectandinspire.in') + '/host/booking-requests',
                'base_url': getattr(settings, 'FRONTEND_URL', 'https://connectandinspire.in'),
            }

            html_content = render_to_string('emails/booking_declined.html', context)

            email = EmailMessage(
                subject=f'Booking Declined: {event.title}',
                body=html_content,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[event.host.user.email],
            )
            email.content_subtype = 'html'
            email.send(fail_silently=False)

            logger.info(f"Booking declined email sent to {event.host.user.email}")
            return True

        except Exception as e:
            logger.error(f"Error sending booking declined email: {str(e)}")
            return False

    @staticmethod
    def send_booking_confirmed_email(event):
        """Send confirmation email to both host and speaker when booking is confirmed"""
        from django.core.mail import EmailMessage

        try:
            # Send to both host and speaker
            recipients = [
                {
                    'name': event.host.user.get_full_name() or event.host.user.first_name,
                    'email': event.host.user.email,
                },
                {
                    'name': event.speaker.user.get_full_name() or event.speaker.user.first_name,
                    'email': event.speaker.user.email,
                }
            ]

            for recipient in recipients:
                context = {
                    'recipient_name': recipient['name'],
                    'event_title': event.title,
                    'speaker_name': event.speaker.user.get_full_name() or event.speaker.user.first_name,
                    'host_name': event.host.user.get_full_name() or event.host.user.first_name,
                    'event_date': event.event_date.strftime('%A, %B %d, %Y at %I:%M %p'),
                    'duration_minutes': event.duration_minutes,
                    'location': event.location,
                    'venue_details': event.venue_details,
                    'final_price': event.final_price,
                    'dashboard_url': getattr(settings, 'FRONTEND_URL', 'https://connectandinspire.in') + ('/speaker/dashboard' if recipient['email'] == event.speaker.user.email else '/host/dashboard'),
                    'base_url': getattr(settings, 'FRONTEND_URL', 'https://connectandinspire.in'),
                }

                html_content = render_to_string('emails/booking_confirmed.html', context)

                email = EmailMessage(
                    subject=f'Booking Confirmed: {event.title}',
                    body=html_content,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    to=[recipient['email']],
                )
                email.content_subtype = 'html'
                email.send(fail_silently=False)

            logger.info(f"Booking confirmed emails sent for event {event.id}")
            return True

        except Exception as e:
            logger.error(f"Error sending booking confirmed email: {str(e)}")
            return False

    @staticmethod
    def send_event_reminder_email(event):
        """Send reminder email 24 hours before event to both host and speaker"""
        from django.core.mail import EmailMessage

        try:
            # Send to both host and speaker
            recipients = [
                {
                    'name': event.host.user.get_full_name() or event.host.user.first_name,
                    'email': event.host.user.email,
                    'is_speaker': False,
                },
                {
                    'name': event.speaker.user.get_full_name() or event.speaker.user.first_name,
                    'email': event.speaker.user.email,
                    'is_speaker': True,
                }
            ]

            for recipient in recipients:
                context = {
                    'recipient_name': recipient['name'],
                    'event_title': event.title,
                    'speaker_name': event.speaker.user.get_full_name() or event.speaker.user.first_name,
                    'host_name': event.host.user.get_full_name() or event.host.user.first_name,
                    'event_date': event.event_date.strftime('%A, %B %d, %Y at %I:%M %p'),
                    'location': event.location,
                    'venue_details': event.venue_details,
                    'is_speaker': recipient['is_speaker'],
                    'dashboard_url': getattr(settings, 'FRONTEND_URL', 'https://connectandinspire.in') + ('/speaker/dashboard' if recipient['is_speaker'] else '/host/dashboard'),
                    'base_url': getattr(settings, 'FRONTEND_URL', 'https://connectandinspire.in'),
                }

                html_content = render_to_string('emails/event_reminder.html', context)

                email = EmailMessage(
                    subject=f'Event Reminder: {event.title} - Tomorrow!',
                    body=html_content,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    to=[recipient['email']],
                )
                email.content_subtype = 'html'
                email.send(fail_silently=False)

            logger.info(f"Event reminder emails sent for event {event.id}")
            return True

        except Exception as e:
            logger.error(f"Error sending event reminder email: {str(e)}")
            return False

    @staticmethod
    def send_review_received_email(rating):
        """Send email to speaker when they receive a review"""
        from django.core.mail import EmailMessage

        try:
            context = {
                'speaker_name': rating.speaker.user.get_full_name() or rating.speaker.user.first_name,
                'host_name': rating.host.user.get_full_name() if rating.host else rating.event.host.user.get_full_name(),
                'event_title': rating.event.title,
                'rating': rating.rating,
                'feedback': rating.feedback,
                'would_recommend': rating.would_recommend,
                'profile_url': getattr(settings, 'FRONTEND_URL', 'https://connectandinspire.in') + f'/speaker/{rating.speaker.id}',
                'dashboard_url': getattr(settings, 'FRONTEND_URL', 'https://connectandinspire.in') + '/speaker/dashboard',
                'base_url': getattr(settings, 'FRONTEND_URL', 'https://connectandinspire.in'),
            }

            html_content = render_to_string('emails/review_received.html', context)

            email = EmailMessage(
                subject=f'New Review Received for {rating.event.title}',
                body=html_content,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[rating.speaker.user.email],
            )
            email.content_subtype = 'html'
            email.send(fail_silently=False)

            logger.info(f"Review received email sent to {rating.speaker.user.email}")
            return True

        except Exception as e:
            logger.error(f"Error sending review received email: {str(e)}")
            return False