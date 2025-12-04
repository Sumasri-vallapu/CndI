"""
Script to verify speaker profile authentication and data persistence
Run this to check which user is logged in and their profile data
"""
import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from django.contrib.auth.models import User
from api.models import Speaker

def verify_speaker_by_email(email):
    """Verify a speaker account by email"""
    print(f"\n{'='*60}")
    print(f"🔍 VERIFYING SPEAKER: {email}")
    print(f"{'='*60}\n")

    try:
        # Find user
        user = User.objects.get(email=email)
        print(f"✅ User Found:")
        print(f"   - ID: {user.id}")
        print(f"   - Email: {user.email}")
        print(f"   - Name: {user.first_name} {user.last_name}")
        print(f"   - Active: {user.is_active}")
        print(f"   - Date Joined: {user.date_joined}\n")

        # Find speaker profile
        try:
            speaker = Speaker.objects.get(user=user)
            print(f"✅ Speaker Profile Found:")
            print(f"   - Speaker ID: {speaker.id}")
            print(f"   - Approval Status: {speaker.approval_status}")
            print(f"   - Profile Status: {speaker.profile_status}")
            print(f"   - Bio: {speaker.bio[:100] if speaker.bio else 'Not set'}...")
            print(f"   - Expertise: {speaker.expertise or 'Not set'}")
            print(f"   - Speaking Topics: {speaker.speaking_topics or 'Not set'}")
            print(f"   - Experience Years: {speaker.experience_years or 0}")
            print(f"   - Location: {speaker.location or 'Not set'}")
            print(f"   - Languages: {speaker.languages or 'Not set'}")
            print(f"   - Industry: {speaker.industry or 'Not set'}")
            print(f"   - Pricing Type: {speaker.pricing_type or 'Not set'}")
            print(f"   - Hourly Rate: ₹{speaker.hourly_rate or 0}")
            print(f"   - Per Event Rate: ₹{speaker.per_event_rate or 0}")
            print(f"   - Average Rating: {speaker.average_rating or 0}")
            print(f"   - Total Reviews: {speaker.total_reviews or 0}")
            print(f"   - Profile Completion: {speaker.profile_completion_percentage or 0}%")
            print(f"\n📝 Profile Data Persistence:")
            print(f"   - All changes to this speaker profile will be saved to database")
            print(f"   - Database file: backend/db.sqlite3")
            print(f"   - Table: api_speaker (ID: {speaker.id})")

        except Speaker.DoesNotExist:
            print(f"⚠️  No Speaker Profile Found")
            print(f"   - A speaker profile will be auto-created when you access /api/speaker/profile/")

    except User.DoesNotExist:
        print(f"❌ No user found with email: {email}")
        print(f"   Please check if you've registered with this email\n")

def list_all_speakers():
    """List all speakers in the database"""
    print(f"\n{'='*60}")
    print(f"📋 ALL SPEAKERS IN DATABASE")
    print(f"{'='*60}\n")

    speakers = Speaker.objects.all().select_related('user')
    print(f"Total Speakers: {speakers.count()}\n")

    for speaker in speakers:
        print(f"Speaker ID: {speaker.id}")
        print(f"  Email: {speaker.user.email}")
        print(f"  Name: {speaker.user.first_name} {speaker.user.last_name}")
        print(f"  Status: {speaker.approval_status} / {speaker.profile_status}")
        print(f"  Profile Completion: {speaker.profile_completion_percentage}%")
        print()

if __name__ == '__main__':
    if len(sys.argv) > 1:
        email = sys.argv[1]
        verify_speaker_by_email(email)
    else:
        print("\n⚙️  Usage: python verify_speaker_profile.py <email>")
        print("   Example: python verify_speaker_profile.py john@example.com\n")
        print("Showing all speakers instead...\n")
        list_all_speakers()
