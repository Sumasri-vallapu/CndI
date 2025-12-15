from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone
import random
import string

class Host(models.Model):
    """Host/Organizer profile model"""
    ORGANIZATION_TYPE_CHOICES = [
        ('corporate', 'Corporate'),
        ('nonprofit', 'Non-profit'),
        ('educational', 'Educational'),
        ('government', 'Government'),
        ('healthcare', 'Healthcare'),
        ('other', 'Other'),
    ]

    APPROVAL_STATUS_CHOICES = [
        ('pending', 'Pending Approval'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE)
    username = models.CharField(max_length=50, unique=True, help_text="Unique username for messaging")
    company_name = models.CharField(max_length=100, blank=True)
    organization_type = models.CharField(max_length=20, choices=ORGANIZATION_TYPE_CHOICES, blank=True)
    website = models.URLField(blank=True)
    bio = models.TextField(max_length=500, blank=True)
    profile_image = models.URLField(blank=True)
    verified = models.BooleanField(default=False)

    # Admin Approval Fields
    approval_status = models.CharField(max_length=20, choices=APPROVAL_STATUS_CHOICES, default='pending')
    rejection_reason = models.TextField(blank=True, help_text="Reason for rejection (if applicable)")
    approved_at = models.DateTimeField(null=True, blank=True)
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='approved_hosts')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.user.first_name} {self.user.last_name} - {self.company_name}"
    
    @property
    def total_events(self):
        return Event.objects.filter(organizer_email=self.user.email).count()
    
    @property
    def completed_events(self):
        return Event.objects.filter(organizer_email=self.user.email, status='completed').count()


class UserProfile(models.Model):
    GENDER_CHOICES = [
        ('male', 'Male'),
        ('female', 'Female'),
        ('other', 'Other'),
    ]
    
    QUALIFICATION_CHOICES = [
        ('10th', '10th Grade'),
        ('12th', '12th Grade'),
        ('diploma', 'Diploma'),
        ('bachelor', "Bachelor's Degree"),
        ('master', "Master's Degree"),
        ('phd', 'PhD'),
    ]
    
    REFERRAL_CHOICES = [
        ('social-media', 'Social Media'),
        ('friend-family', 'Friend/Family'),
        ('google-search', 'Google Search'),
        ('advertisement', 'Advertisement'),
        ('news-article', 'News Article'),
        ('government-office', 'Government Office'),
        ('other', 'Other'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE)
    
    # Personal Information
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, blank=True)
    occupation = models.CharField(max_length=100, blank=True)
    phone = models.CharField(max_length=15, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    qualification = models.CharField(max_length=20, choices=QUALIFICATION_CHOICES, blank=True)
    
    # Location Information
    state = models.CharField(max_length=100, blank=True)
    district = models.CharField(max_length=100, blank=True)
    mandal = models.CharField(max_length=100, blank=True)
    panchayath = models.CharField(max_length=100, blank=True)
    
    # Referral Source
    referral_source = models.CharField(max_length=20, choices=REFERRAL_CHOICES, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.first_name} {self.user.last_name} ({self.user.email})"
    
class State(models.Model):
    state_name = models.CharField(max_length=100)

    def __str__(self):
        return self.state_name


class District(models.Model):
    state = models.ForeignKey(State, on_delete=models.CASCADE)
    district_name = models.CharField(max_length=100)
    

    def __str__(self):
        return self.district_name

class Mandal(models.Model):
    district = models.ForeignKey(District, on_delete=models.CASCADE)
    mandal_name = models.CharField(max_length=100)

    def __str__(self):
        return self.mandal_name


class GramPanchayat(models.Model):
    mandal = models.ForeignKey(Mandal, on_delete=models.CASCADE)
    gram_panchayat_name = models.CharField(max_length=100)

    def __str__(self):
        return self.gram_panchayat_name


class Speaker(models.Model):
    """Speaker profile model"""
    EXPERTISE_CHOICES = [
        ('technology', 'Technology'),
        ('healthcare', 'Healthcare'),
        ('business', 'Business'),
        ('education', 'Education'),
        ('science', 'Science'),
        ('arts', 'Arts & Culture'),
        ('sports', 'Sports'),
        ('government', 'Government'),
        ('social', 'Social Issues'),
        ('other', 'Other'),
    ]

    AVAILABILITY_STATUS = [
        ('available', 'Available'),
        ('busy', 'Busy'),
        ('unavailable', 'Unavailable'),
    ]

    APPROVAL_STATUS_CHOICES = [
        ('pending', 'Pending Approval'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    PROFILE_STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('published', 'Published'),
        ('paused', 'Paused'),
    ]

    PRICING_TYPE_CHOICES = [
        ('hourly', 'Hourly Rate'),
        ('per_event', 'Per Event'),
        ('both', 'Both'),
        ('package', 'Package Deals'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE)
    username = models.CharField(max_length=50, unique=True, help_text="Unique username for messaging")
    bio = models.TextField(max_length=1000, blank=True)
    expertise = models.CharField(max_length=20, choices=EXPERTISE_CHOICES, blank=True)
    speaking_topics = models.TextField(help_text="Comma-separated list of speaking topics", blank=True)
    experience_years = models.PositiveIntegerField(default=0)

    # Pricing Fields
    pricing_type = models.CharField(max_length=20, choices=PRICING_TYPE_CHOICES, default='hourly')
    hourly_rate = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    per_event_rate = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, help_text="Base rate per event")

    # Profile Status
    profile_status = models.CharField(max_length=20, choices=PROFILE_STATUS_CHOICES, default='draft')

    availability_status = models.CharField(max_length=20, choices=AVAILABILITY_STATUS, default='available')
    profile_image = models.URLField(blank=True)
    website = models.URLField(blank=True)
    social_media = models.JSONField(default=dict, blank=True)
    location = models.CharField(max_length=200, blank=True, help_text="City, State/Country")
    languages = models.CharField(max_length=200, blank=True, help_text="Comma-separated languages")
    industry = models.CharField(max_length=100, blank=True)

    # Portfolio & Past Work
    portfolio_videos = models.JSONField(
        default=list,
        blank=True,
        help_text="List of video objects: [{title, url, thumbnail_url, description}]"
    )
    portfolio_images = models.JSONField(
        default=list,
        blank=True,
        help_text="List of image URLs"
    )
    past_events = models.JSONField(
        default=list,
        blank=True,
        help_text="List of past event objects: [{title, organization, date, description, audience_size}]"
    )

    # Performance Metrics
    response_time_hours = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Average response time in hours"
    )
    completion_rate = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=100.00,
        help_text="Percentage of completed bookings"
    )

    # Admin Approval Fields
    # Speakers are auto-approved (unlike hosts who need manual approval)
    approval_status = models.CharField(max_length=20, choices=APPROVAL_STATUS_CHOICES, default='approved')
    rejection_reason = models.TextField(blank=True, help_text="Reason for rejection (if applicable)")
    approved_at = models.DateTimeField(null=True, blank=True)
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='approved_speakers')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.first_name} {self.user.last_name} - {self.expertise}"

    @property
    def average_rating(self):
        ratings = self.event_ratings.all()
        if ratings:
            return sum(rating.rating for rating in ratings) / len(ratings)
        return 0

    @property
    def total_reviews(self):
        return self.event_ratings.count()

    @property
    def profile_completion_percentage(self):
        """Calculate profile completion percentage"""
        fields_to_check = [
            bool(self.bio),
            bool(self.expertise),
            bool(self.speaking_topics),
            bool(self.experience_years > 0),
            bool(self.profile_image),
            bool(self.location),
            bool(self.languages),
            bool(self.hourly_rate or self.per_event_rate),
            len(self.portfolio_videos) > 0 or len(self.portfolio_images) > 0,
            len(self.past_events) > 0,
        ]
        completed = sum(fields_to_check)
        total = len(fields_to_check)
        return round((completed / total) * 100, 2)

    def can_publish(self):
        """Check if profile meets minimum requirements to publish"""
        return self.profile_completion_percentage >= 70


class SpeakerPortfolioItem(models.Model):
    """Portfolio items for speakers (videos, images, documents)"""
    ITEM_TYPE_CHOICES = [
        ('video', 'Video'),
        ('image', 'Image'),
        ('document', 'Document'),
    ]

    speaker = models.ForeignKey(Speaker, on_delete=models.CASCADE, related_name='portfolio_items')
    item_type = models.CharField(max_length=20, choices=ITEM_TYPE_CHOICES)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    url = models.URLField(help_text="URL to video (YouTube, Vimeo) or image")
    thumbnail_url = models.URLField(blank=True, help_text="Thumbnail for videos")
    display_order = models.PositiveIntegerField(default=0)
    is_featured = models.BooleanField(default=False, help_text="Show on profile prominently")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['speaker', 'display_order', '-created_at']

    def __str__(self):
        return f"{self.speaker.user.first_name} - {self.title} ({self.item_type})"


class PricingPackage(models.Model):
    """Pricing packages for speakers (e.g., Basic Talk, Workshop, Full-Day Training)"""
    PACKAGE_TYPE_CHOICES = [
        ('talk', 'Talk/Presentation'),
        ('workshop', 'Workshop'),
        ('training', 'Training Session'),
        ('keynote', 'Keynote Speech'),
        ('panel', 'Panel Discussion'),
        ('consultation', 'Consultation'),
        ('custom', 'Custom Package'),
    ]

    speaker = models.ForeignKey(Speaker, on_delete=models.CASCADE, related_name='pricing_packages')
    package_name = models.CharField(max_length=100, help_text="e.g., 'Basic Talk', 'Half-Day Workshop'")
    package_type = models.CharField(max_length=20, choices=PACKAGE_TYPE_CHOICES)
    description = models.TextField(help_text="What's included in this package")
    price = models.DecimalField(max_digits=10, decimal_places=2)
    duration_hours = models.DecimalField(max_digits=4, decimal_places=1, help_text="Duration in hours")

    # What's included
    includes_qa = models.BooleanField(default=True, help_text="Includes Q&A session")
    includes_materials = models.BooleanField(default=False, help_text="Includes handouts/materials")
    includes_recording = models.BooleanField(default=False, help_text="Allows recording")
    max_audience_size = models.PositiveIntegerField(null=True, blank=True, help_text="Maximum audience size (optional)")

    # Additional options
    additional_features = models.JSONField(
        default=list,
        blank=True,
        help_text="List of additional features: ['Feature 1', 'Feature 2']"
    )

    is_active = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0, help_text="Order to display packages")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['speaker', 'display_order', 'price']
        unique_together = ['speaker', 'package_name']

    def __str__(self):
        return f"{self.speaker.user.first_name} - {self.package_name} (₹{self.price})"


class Event(models.Model):
    """Event model for speaking engagements"""
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('inquiry', 'Inquiry'),
        ('pending', 'Pending Speaker Response'),
        ('accepted', 'Accepted by Speaker'),
        ('declined', 'Declined by Speaker'),
        ('confirmed', 'Confirmed Booking'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    EVENT_TYPE_CHOICES = [
        ('conference', 'Conference'),
        ('workshop', 'Workshop'),
        ('seminar', 'Seminar'),
        ('webinar', 'Webinar'),
        ('panel', 'Panel Discussion'),
        ('keynote', 'Keynote'),
        ('training', 'Training Session'),
        ('other', 'Other'),
    ]

    URGENCY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
    ]

    # Basic Information
    title = models.CharField(max_length=200)
    description = models.TextField()
    speaker = models.ForeignKey(Speaker, on_delete=models.CASCADE, related_name='events')
    host = models.ForeignKey('Host', on_delete=models.CASCADE, related_name='booking_requests', null=True, blank=True)

    # Organizer Information (kept for backward compatibility)
    organizer_name = models.CharField(max_length=100)
    organizer_email = models.EmailField()
    organizer_company = models.CharField(max_length=100, blank=True)
    organizer_phone = models.CharField(max_length=20, blank=True)
    
    # Event Details
    event_date = models.DateTimeField()
    duration_minutes = models.PositiveIntegerField()
    location = models.CharField(max_length=300)
    venue_details = models.TextField(blank=True, help_text="Detailed venue information")
    event_type = models.CharField(max_length=20, choices=EVENT_TYPE_CHOICES)
    audience = models.CharField(max_length=200)
    audience_size = models.PositiveIntegerField()

    # Requirements and Budget
    requirements = models.TextField(blank=True)
    special_requests = models.TextField(blank=True, help_text="Special requests from host")
    budget_min = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    budget_max = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

    # Booking Flow - Pricing Negotiation
    requested_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Host's proposed budget"
    )
    quoted_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Speaker's counter-offer price"
    )
    final_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Agreed final price"
    )

    # Status and Metadata
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='pending')
    urgency = models.CharField(max_length=10, choices=URGENCY_CHOICES, default='medium')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Response tracking
    responded_at = models.DateTimeField(null=True, blank=True)
    response_notes = models.TextField(blank=True)
    declined_reason = models.TextField(blank=True, help_text="Reason for declining (if applicable)")
    counter_offer_notes = models.TextField(blank=True, help_text="Notes about counter-offer")

    # Completion tracking (Phase 3)
    completed_at = models.DateTimeField(null=True, blank=True, help_text="When event was marked complete")
    completion_notes = models.TextField(blank=True, help_text="Notes added when completing event")
    marked_complete_by = models.CharField(max_length=10, blank=True, help_text="Who marked it complete: 'host' or 'speaker'")

    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.title} - {self.speaker.user.first_name} {self.speaker.user.last_name}"
    
    @property
    def budget_range(self):
        if self.budget_min and self.budget_max:
            return f"${self.budget_min:,.0f} - ${self.budget_max:,.0f}"
        elif self.budget_min:
            return f"${self.budget_min:,.0f}+"
        return "Budget not specified"


class SpeakerAvailability(models.Model):
    """Speaker availability calendar"""
    speaker = models.ForeignKey(Speaker, on_delete=models.CASCADE, related_name='availability')
    date = models.DateField()
    is_available = models.BooleanField(default=True)
    notes = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ['speaker', 'date']
        ordering = ['date']
    
    def __str__(self):
        status = "Available" if self.is_available else "Unavailable"
        return f"{self.speaker.user.first_name} - {self.date} - {status}"


class Payment(models.Model):
    """Payment tracking for speaking engagements"""
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('refunded', 'Refunded'),
    ]

    PAYMENT_METHOD_CHOICES = [
        ('razorpay', 'Razorpay'),
        ('bank_transfer', 'Bank Transfer'),
        ('cash', 'Cash'),
        ('other', 'Other'),
    ]

    event = models.OneToOneField(Event, on_delete=models.CASCADE, related_name='payment')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, default='INR')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')

    # Payment processing details
    payment_method = models.CharField(max_length=50, choices=PAYMENT_METHOD_CHOICES, default='razorpay', blank=True)
    transaction_id = models.CharField(max_length=100, blank=True, help_text="General transaction reference")
    payment_date = models.DateTimeField(null=True, blank=True)

    # Razorpay integration (Phase 3)
    razorpay_order_id = models.CharField(max_length=100, blank=True, help_text="Razorpay order ID")
    razorpay_payment_id = models.CharField(max_length=100, blank=True, help_text="Razorpay payment ID")
    razorpay_signature = models.CharField(max_length=255, blank=True, help_text="Razorpay signature for verification")

    # Additional tracking
    paid_by = models.ForeignKey('Host', on_delete=models.SET_NULL, null=True, blank=True, related_name='payments_made')
    paid_to = models.ForeignKey('Speaker', on_delete=models.SET_NULL, null=True, blank=True, related_name='payments_received')
    notes = models.TextField(blank=True, help_text="Internal notes about payment")

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Payment for {self.event.title} - ₹{self.amount}"


class Conversation(models.Model):
    """Conversation between host and speaker"""
    host = models.ForeignKey(User, on_delete=models.CASCADE, related_name='host_conversations')
    speaker = models.ForeignKey(User, on_delete=models.CASCADE, related_name='speaker_conversations')
    event = models.ForeignKey(Event, on_delete=models.SET_NULL, null=True, blank=True, related_name='conversations')
    subject = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']
        unique_together = ['host', 'speaker', 'event']

    def __str__(self):
        return f"Conversation: {self.host.email} - {self.speaker.email}"

    @property
    def last_message(self):
        return self.messages.first()

    @property
    def unread_count_for_host(self):
        return self.messages.filter(sender=self.speaker, is_read=False).count()

    @property
    def unread_count_for_speaker(self):
        return self.messages.filter(sender=self.host, is_read=False).count()


class Message(models.Model):
    """Message system for host-speaker communication"""
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    recipient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='received_messages')
    body = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.sender.first_name} to {self.recipient.first_name} - {self.created_at}"


class EventRating(models.Model):
    """Rating and feedback for completed events"""
    event = models.OneToOneField(Event, on_delete=models.CASCADE, related_name='rating')
    speaker = models.ForeignKey(Speaker, on_delete=models.CASCADE, related_name='event_ratings')
    host = models.ForeignKey('Host', on_delete=models.CASCADE, related_name='ratings_given', null=True, blank=True)  # Phase 3
    organizer_name = models.CharField(max_length=100)  # Kept for backward compatibility

    # Rating details
    rating = models.PositiveIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    feedback = models.TextField(blank=True)
    would_recommend = models.BooleanField(default=True)

    # Detailed ratings (Phase 3)
    communication_rating = models.PositiveIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)], null=True, blank=True)
    content_quality_rating = models.PositiveIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)], null=True, blank=True)
    professionalism_rating = models.PositiveIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)], null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.event.title} - {self.rating}/5 stars"


class OTPVerification(models.Model):
    """OTP model for email verification"""
    PURPOSE_CHOICES = [
        ('signup_host', 'Host Signup'),
        ('signup_speaker', 'Speaker Signup'),
        ('forgot_password', 'Forgot Password'),
    ]
    
    email = models.EmailField()
    otp_code = models.CharField(max_length=4)
    purpose = models.CharField(max_length=20, choices=PURPOSE_CHOICES)
    is_verified = models.BooleanField(default=False)
    attempts = models.PositiveIntegerField(default=0)
    max_attempts = models.PositiveIntegerField(default=3)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    
    class Meta:
        ordering = ['-created_at']
        # Removed unique_together constraint to allow multiple OTP attempts
    
    def save(self, *args, **kwargs):
        if not self.otp_code:
            self.otp_code = self.generate_otp()
        if not self.expires_at:
            self.expires_at = timezone.now() + timezone.timedelta(minutes=10)
        super().save(*args, **kwargs)
    
    @staticmethod
    def generate_otp():
        return ''.join(random.choices(string.digits, k=4))
    
    def is_expired(self):
        return timezone.now() > self.expires_at
    
    def is_valid(self):
        return not self.is_expired() and not self.is_verified and self.attempts < self.max_attempts
    
    def increment_attempts(self):
        self.attempts += 1
        self.save()
    
    def __str__(self):
        return f"{self.email} - {self.purpose} - {self.otp_code}"


class PendingUser(models.Model):
    """Temporary storage for user data during signup process"""
    USER_TYPE_CHOICES = [
        ('host', 'Host'),
        ('speaker', 'Speaker/Guest'),
    ]

    email = models.EmailField(unique=True)
    user_type = models.CharField(max_length=10, choices=USER_TYPE_CHOICES)
    username = models.CharField(max_length=50, blank=True)
    first_name = models.CharField(max_length=30, blank=True)
    last_name = models.CharField(max_length=30, blank=True)
    password_hash = models.CharField(max_length=128, blank=True)  # Will be set after OTP verification
    additional_data = models.JSONField(default=dict, blank=True)  # Store any additional signup data
    is_email_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.email} - {self.user_type}"


class Notification(models.Model):
    """In-app notifications for users"""
    NOTIFICATION_TYPE_CHOICES = [
        ('booking_request', 'Booking Request'),
        ('booking_response', 'Booking Response'),
        ('message', 'New Message'),
        ('payment', 'Payment Update'),
        ('event_reminder', 'Event Reminder'),
        ('rating', 'New Rating'),
        ('approval', 'Account Approval'),
        ('system', 'System Notification'),
    ]

    recipient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    notification_type = models.CharField(max_length=30, choices=NOTIFICATION_TYPE_CHOICES)
    title = models.CharField(max_length=200)
    message = models.TextField()
    link = models.CharField(max_length=500, blank=True, help_text="URL to navigate to when clicked")

    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)

    # Additional metadata for complex notifications
    metadata = models.JSONField(default=dict, blank=True, help_text="Additional notification data")

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['recipient', '-created_at']),
            models.Index(fields=['recipient', 'is_read']),
        ]

    def __str__(self):
        return f"{self.recipient.email} - {self.title}"

    def mark_as_read(self):
        """Mark notification as read"""
        if not self.is_read:
            self.is_read = True
            self.read_at = timezone.now()
            self.save()


class ContactSubmission(models.Model):
    """Contact form submissions"""
    name = models.CharField(max_length=100)
    email = models.EmailField()
    subject = models.CharField(max_length=200)
    message = models.TextField()
    is_responded = models.BooleanField(default=False)
    responded_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} - {self.subject}"