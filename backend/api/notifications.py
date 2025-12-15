"""
Notification utility functions for creating in-app notifications
"""
from .models import Notification
from django.contrib.auth.models import User


def create_notification(recipient, notification_type, title, message, link='', metadata=None):
    """
    Create a notification for a user

    Args:
        recipient: User object who will receive the notification
        notification_type: Type of notification (booking_request, message, payment, etc.)
        title: Short title for the notification
        message: Detailed message
        link: Optional URL to navigate to when clicked
        metadata: Optional dict with additional data

    Returns:
        Notification object
    """
    if metadata is None:
        metadata = {}

    notification = Notification.objects.create(
        recipient=recipient,
        notification_type=notification_type,
        title=title,
        message=message,
        link=link,
        metadata=metadata
    )

    return notification


# ==================== BOOKING NOTIFICATIONS ====================

def notify_booking_request_received(event):
    """Notify speaker when they receive a new booking request"""
    speaker_user = event.speaker.user
    host_name = event.host.user.get_full_name() or event.organizer_name

    return create_notification(
        recipient=speaker_user,
        notification_type='booking_request',
        title='New Booking Request',
        message=f'{host_name} sent you a booking request for "{event.title}"',
        link=f'/speaker/booking-requests/{event.id}',
        metadata={
            'event_id': event.id,
            'host_id': event.host.id if event.host else None,
            'event_title': event.title,
        }
    )


def notify_booking_accepted(event):
    """Notify host when speaker accepts their booking request"""
    host_user = event.host.user
    speaker_name = event.speaker.user.get_full_name()

    return create_notification(
        recipient=host_user,
        notification_type='booking_response',
        title='Booking Request Accepted!',
        message=f'{speaker_name} accepted your booking request for "{event.title}"',
        link=f'/host/booking-requests/{event.id}',
        metadata={
            'event_id': event.id,
            'speaker_id': event.speaker.id,
            'event_title': event.title,
            'status': 'accepted'
        }
    )


def notify_booking_declined(event):
    """Notify host when speaker declines their booking request"""
    host_user = event.host.user
    speaker_name = event.speaker.user.get_full_name()

    return create_notification(
        recipient=host_user,
        notification_type='booking_response',
        title='Booking Request Declined',
        message=f'{speaker_name} declined your booking request for "{event.title}"',
        link=f'/host/booking-requests/{event.id}',
        metadata={
            'event_id': event.id,
            'speaker_id': event.speaker.id,
            'event_title': event.title,
            'status': 'declined',
            'reason': event.declined_reason
        }
    )


def notify_booking_confirmed(event):
    """Notify both host and speaker when booking is confirmed"""
    speaker_user = event.speaker.user
    host_user = event.host.user

    # Notify speaker
    create_notification(
        recipient=speaker_user,
        notification_type='booking_response',
        title='Booking Confirmed!',
        message=f'Your booking for "{event.title}" has been confirmed',
        link=f'/speaker/bookings/{event.id}',
        metadata={
            'event_id': event.id,
            'host_id': event.host.id,
            'event_title': event.title,
            'status': 'confirmed'
        }
    )

    # Notify host
    return create_notification(
        recipient=host_user,
        notification_type='booking_response',
        title='Booking Confirmed!',
        message=f'Booking for "{event.title}" has been confirmed',
        link=f'/host/bookings/{event.id}',
        metadata={
            'event_id': event.id,
            'speaker_id': event.speaker.id,
            'event_title': event.title,
            'status': 'confirmed'
        }
    )


def notify_booking_cancelled(event, cancelled_by_role):
    """Notify the other party when a booking is cancelled"""
    # Determine who to notify (the opposite party)
    if cancelled_by_role == 'host':
        recipient = event.speaker.user
        canceller_name = event.host.user.get_full_name()
        link = f'/speaker/bookings/{event.id}'
    else:
        recipient = event.host.user
        canceller_name = event.speaker.user.get_full_name()
        link = f'/host/bookings/{event.id}'

    return create_notification(
        recipient=recipient,
        notification_type='booking_response',
        title='Booking Cancelled',
        message=f'{canceller_name} cancelled the booking for "{event.title}"',
        link=link,
        metadata={
            'event_id': event.id,
            'event_title': event.title,
            'status': 'cancelled',
            'cancelled_by': cancelled_by_role
        }
    )


# ==================== MESSAGE NOTIFICATIONS ====================

def notify_new_message(message):
    """Notify user when they receive a new message"""
    recipient = message.recipient
    sender_name = message.sender.get_full_name()

    return create_notification(
        recipient=recipient,
        notification_type='message',
        title=f'New message from {sender_name}',
        message=message.body[:100] + ('...' if len(message.body) > 100 else ''),
        link=f'/messages/{message.conversation.id}',
        metadata={
            'conversation_id': message.conversation.id,
            'message_id': message.id,
            'sender_id': message.sender.id,
        }
    )


# ==================== PAYMENT NOTIFICATIONS ====================

def notify_payment_pending(payment):
    """Notify host when payment is pending"""
    host_user = payment.paid_by.user

    return create_notification(
        recipient=host_user,
        notification_type='payment',
        title='Payment Pending',
        message=f'Payment of ₹{payment.amount} is pending for "{payment.event.title}"',
        link=f'/host/payments/{payment.id}',
        metadata={
            'payment_id': payment.id,
            'event_id': payment.event.id,
            'amount': str(payment.amount),
            'status': 'pending'
        }
    )


def notify_payment_completed(payment):
    """Notify both parties when payment is completed"""
    host_user = payment.paid_by.user
    speaker_user = payment.paid_to.user

    # Notify host
    create_notification(
        recipient=host_user,
        notification_type='payment',
        title='Payment Completed',
        message=f'Payment of ₹{payment.amount} for "{payment.event.title}" has been completed',
        link=f'/host/payments/{payment.id}',
        metadata={
            'payment_id': payment.id,
            'event_id': payment.event.id,
            'amount': str(payment.amount),
            'status': 'completed'
        }
    )

    # Notify speaker
    return create_notification(
        recipient=speaker_user,
        notification_type='payment',
        title='Payment Received',
        message=f'You received ₹{payment.amount} for "{payment.event.title}"',
        link=f'/speaker/payments/{payment.id}',
        metadata={
            'payment_id': payment.id,
            'event_id': payment.event.id,
            'amount': str(payment.amount),
            'status': 'completed'
        }
    )


# ==================== RATING NOTIFICATIONS ====================

def notify_rating_received(event_rating):
    """Notify speaker when they receive a rating"""
    speaker_user = event_rating.speaker.user
    host_name = event_rating.host.user.get_full_name() if event_rating.host else event_rating.organizer_name

    return create_notification(
        recipient=speaker_user,
        notification_type='rating',
        title='New Rating Received',
        message=f'{host_name} rated you {event_rating.rating}/5 stars for "{event_rating.event.title}"',
        link=f'/speaker/ratings/{event_rating.id}',
        metadata={
            'rating_id': event_rating.id,
            'event_id': event_rating.event.id,
            'rating': event_rating.rating,
            'would_recommend': event_rating.would_recommend
        }
    )


# ==================== APPROVAL NOTIFICATIONS ====================

def notify_account_approved(user, user_type):
    """Notify user when their account is approved"""
    return create_notification(
        recipient=user,
        notification_type='approval',
        title='Account Approved!',
        message=f'Congratulations! Your {user_type} account has been approved. You can now access all features.',
        link='/dashboard',
        metadata={
            'user_type': user_type,
            'approval_status': 'approved'
        }
    )


def notify_account_rejected(user, user_type, reason=''):
    """Notify user when their account is rejected"""
    message = f'Your {user_type} account application was not approved.'
    if reason:
        message += f' Reason: {reason}'

    return create_notification(
        recipient=user,
        notification_type='approval',
        title='Account Application Update',
        message=message,
        link='/contact',
        metadata={
            'user_type': user_type,
            'approval_status': 'rejected',
            'reason': reason
        }
    )


# ==================== EVENT REMINDER NOTIFICATIONS ====================

def notify_event_reminder(event, hours_before):
    """Notify both parties about upcoming event"""
    speaker_user = event.speaker.user
    host_user = event.host.user

    # Notify speaker
    create_notification(
        recipient=speaker_user,
        notification_type='event_reminder',
        title=f'Event Reminder: {event.title}',
        message=f'Your event "{event.title}" is in {hours_before} hours',
        link=f'/speaker/events/{event.id}',
        metadata={
            'event_id': event.id,
            'event_title': event.title,
            'hours_before': hours_before
        }
    )

    # Notify host
    return create_notification(
        recipient=host_user,
        notification_type='event_reminder',
        title=f'Event Reminder: {event.title}',
        message=f'Your event "{event.title}" is in {hours_before} hours',
        link=f'/host/events/{event.id}',
        metadata={
            'event_id': event.id,
            'event_title': event.title,
            'hours_before': hours_before
        }
    )


# ==================== SYSTEM NOTIFICATIONS ====================

def notify_system_message(user, title, message, link=''):
    """Send a system notification to a user"""
    return create_notification(
        recipient=user,
        notification_type='system',
        title=title,
        message=message,
        link=link,
        metadata={'source': 'system'}
    )
