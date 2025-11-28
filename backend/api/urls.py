from django.urls import path
from django.conf import settings
from api import views
from .views import (
    get_states, get_districts, get_mandals, get_grampanchayats,
    HostListCreateView, HostDetailView, SpeakerListView, SpeakerDetailView,
    EventListCreateView, EventDetailView, MessageListCreateView, MessageDetailView,
    PaymentListView, speaker_availability, update_speaker_availability,
    event_response, mark_message_read, create_payment, create_event_rating,
    host_dashboard_stats, speaker_dashboard_stats
)
from . import auth_views, api_views

urlpatterns = [
    # New OTP-based Authentication URLs
    path('auth/signup-request/', auth_views.signup_request, name='auth-signup-request'),
    path('auth/verify-otp/', auth_views.verify_otp, name='auth-verify-otp'),
    path('auth/set-password/', auth_views.set_password, name='auth-set-password'),
    path('auth/login/', auth_views.login, name='auth-login'),
    path('auth/forgot-password/', auth_views.forgot_password, name='auth-forgot-password'),
    path('auth/reset-password/', auth_views.reset_password, name='auth-reset-password'),
    path('auth/resend-otp/', auth_views.resend_otp, name='auth-resend-otp'),
    path('auth/check-email-exists/', auth_views.check_email_exists, name='auth-check-email-exists'),
    path('auth/approval-status/', auth_views.check_approval_status, name='auth-approval-status'),

    # location api   
    path('states/', get_states, name='get_states'),
    path('districts/', get_districts, name='get_districts'),
    path('mandals/', get_mandals, name='get_mandals'),
    path('grampanchayats/', get_grampanchayats, name='get_grampanchayats'),
    
    # Host management URLs
    path('hosts/', HostListCreateView.as_view(), name='host-list-create'),
    path('hosts/<int:pk>/', HostDetailView.as_view(), name='host-detail'),
    path('host-dashboard-stats/', host_dashboard_stats, name='host-dashboard-stats'),
    
    # Speaker URLs
    path('speakers/', SpeakerListView.as_view(), name='speaker-list'),
    path('speakers/<int:pk>/', SpeakerDetailView.as_view(), name='speaker-detail'),
    path('speaker-availability/<int:speaker_id>/', speaker_availability, name='speaker-availability'),
    path('update-speaker-availability/', update_speaker_availability, name='update-speaker-availability'),
    path('speaker-dashboard-stats/', speaker_dashboard_stats, name='speaker-dashboard-stats'),
    
    # Event URLs
    path('events/', EventListCreateView.as_view(), name='event-list-create'),
    path('events/<int:pk>/', EventDetailView.as_view(), name='event-detail'),
    path('event-response/<int:event_id>/', event_response, name='event-response'),
    
    # Message URLs
    path('messages/', MessageListCreateView.as_view(), name='message-list-create'),
    path('messages/<int:pk>/', MessageDetailView.as_view(), name='message-detail'),
    path('mark-message-read/<int:message_id>/', mark_message_read, name='mark-message-read'),
    
    # Payment URLs
    path('payments/', PaymentListView.as_view(), name='payment-list'),
    path('create-payment/', create_payment, name='create-payment'),
    
    # Rating URLs
    path('create-event-rating/', create_event_rating, name='create-event-rating'),

    # ==================== NEW COMPREHENSIVE API ENDPOINTS ====================

    # Host Endpoints
    path('api/host/profile/', api_views.host_profile, name='api-host-profile'),
    path('api/host/dashboard/', api_views.host_dashboard, name='api-host-dashboard'),
    path('api/host/requests/', api_views.host_requests, name='api-host-requests'),

    # Speaker Endpoints
    path('api/speakers/', api_views.speakers_list, name='api-speakers-list'),
    path('api/speaker/profile/', api_views.speaker_profile, name='api-speaker-profile'),
    path('api/speaker/profile/<int:speaker_id>/', api_views.speaker_profile, name='api-speaker-profile-detail'),
    path('api/speaker/dashboard/', api_views.speaker_dashboard, name='api-speaker-dashboard'),
    path('api/speaker/events/', api_views.speaker_events, name='api-speaker-events'),
    path('api/speaker/<int:speaker_id>/ratings/', api_views.speaker_ratings, name='api-speaker-ratings'),

    # Speaker Portfolio Endpoints
    path('api/speaker/portfolio/', api_views.speaker_portfolio_items, name='api-speaker-portfolio'),
    path('api/speaker/portfolio/<int:item_id>/', api_views.speaker_portfolio_item_detail, name='api-speaker-portfolio-detail'),

    # Speaker Pricing Endpoints
    path('api/speaker/pricing-packages/', api_views.speaker_pricing_packages, name='api-speaker-pricing-packages'),
    path('api/speaker/pricing-packages/<int:package_id>/', api_views.speaker_pricing_package_detail, name='api-speaker-pricing-package-detail'),

    # Speaker Profile Status Endpoints
    path('api/speaker/profile/publish/', api_views.speaker_publish_profile, name='api-speaker-publish-profile'),
    path('api/speaker/profile/pause/', api_views.speaker_pause_profile, name='api-speaker-pause-profile'),
    path('api/speaker/profile/unpublish/', api_views.speaker_unpublish_profile, name='api-speaker-unpublish-profile'),

    # Public Speaker Profile
    path('api/speakers/<int:speaker_id>/public/', api_views.speaker_public_profile, name='api-speaker-public-profile'),

    # Booking Request Endpoints (Phase 2)
    path('api/bookings/create/', api_views.create_booking_request, name='api-create-booking-request'),
    path('api/bookings/host/requests/', api_views.host_booking_requests, name='api-host-booking-requests'),
    path('api/bookings/speaker/incoming/', api_views.speaker_incoming_requests, name='api-speaker-incoming-requests'),
    path('api/bookings/<int:event_id>/', api_views.booking_detail, name='api-booking-detail'),
    path('api/bookings/<int:event_id>/accept/', api_views.accept_booking_request, name='api-accept-booking'),
    path('api/bookings/<int:event_id>/decline/', api_views.decline_booking_request, name='api-decline-booking'),
    path('api/bookings/<int:event_id>/counter-offer/', api_views.counter_offer_booking, name='api-counter-offer-booking'),
    path('api/bookings/<int:event_id>/confirm/', api_views.confirm_booking, name='api-confirm-booking'),
    path('api/bookings/<int:event_id>/cancel/', api_views.cancel_booking, name='api-cancel-booking'),

    # Phase 3: Post-Booking Management Endpoints
    path('api/events/<int:event_id>/complete/', api_views.mark_event_complete, name='api-mark-event-complete'),
    path('api/events/<int:event_id>/payment/', api_views.event_payment, name='api-event-payment'),
    path('api/payments/<int:payment_id>/verify-razorpay/', api_views.verify_razorpay_payment, name='api-verify-razorpay-payment'),
    path('api/events/<int:event_id>/rate/', api_views.submit_event_rating, name='api-submit-event-rating'),
    path('api/speakers/<int:speaker_id>/statistics/', api_views.speaker_statistics, name='api-speaker-statistics'),

    # Event/Request Endpoints (Legacy - kept for backward compatibility)
    path('api/requests/create/', api_views.create_speaker_request, name='api-create-request'),
    path('api/events/<int:event_id>/', api_views.event_detail, name='api-event-detail'),
    path('api/events/<int:event_id>/update-status/', api_views.update_event_status, name='api-update-event-status'),

    # Availability Endpoints
    path('api/speaker/<int:speaker_id>/availability/', api_views.speaker_availability, name='api-speaker-availability'),
    path('api/speaker/availability/update/', api_views.update_availability, name='api-update-availability'),

    # Messaging/Conversation Endpoints
    path('api/conversations/', api_views.conversations_list, name='api-conversations-list'),
    path('api/conversations/create/', api_views.create_conversation, name='api-create-conversation'),
    path('api/conversations/<int:conversation_id>/messages/', api_views.conversation_messages, name='api-conversation-messages'),
    path('api/messages/send/', api_views.send_message, name='api-send-message'),

    # Payment Endpoints
    path('api/payments/', api_views.payments_list, name='api-payments-list'),
    path('api/payments/create/', api_views.create_payment, name='api-create-payment'),
    path('api/payments/<int:payment_id>/update-status/', api_views.update_payment_status, name='api-update-payment-status'),

    # Rating Endpoints
    path('api/ratings/create/', api_views.create_rating, name='api-create-rating'),

    # Notification Endpoints
    path('api/notifications/', api_views.notifications_list, name='api-notifications-list'),
    path('api/notifications/<int:notification_id>/read/', api_views.mark_notification_read, name='api-mark-notification-read'),
    path('api/notifications/mark-all-read/', api_views.mark_all_notifications_read, name='api-mark-all-notifications-read'),
    path('api/notifications/<int:notification_id>/delete/', api_views.delete_notification, name='api-delete-notification'),
    path('api/notifications/unread-count/', api_views.unread_notifications_count, name='api-unread-notifications-count'),

    # Razorpay Payment Endpoints
    path('api/razorpay/create-order/', api_views.create_razorpay_order, name='api-create-razorpay-order'),
    path('api/razorpay/verify-payment/', api_views.verify_razorpay_payment, name='api-verify-razorpay-payment'),

    # Contact Form Endpoint
    path('contact/', api_views.contact_form, name='api-contact-form'),

    # File Upload Endpoints
    path('api/upload/profile-image/', api_views.upload_profile_image, name='api-upload-profile-image'),
    path('api/upload/document/', api_views.upload_document, name='api-upload-document'),
]

# Add debug endpoints only in development mode
if settings.DEBUG:
    urlpatterns += [
        path('debug/otps/', auth_views.debug_otps, name='debug-otps'),
        path('debug/pending-users/', auth_views.debug_pending_users, name='debug-pending-users'),
        path('debug/users/', views.debug_users, name='debug-users'),
    ]
