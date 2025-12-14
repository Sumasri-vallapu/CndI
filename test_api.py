#!/usr/bin/env python3
"""
Quick script to test the booking requests API endpoint
"""
import os
import sys
import django

# Setup Django
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'backend'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from django.contrib.auth import get_user_model
from api.models import Event, Host

User = get_user_model()

print("=" * 60)
print("DEBUGGING BOOKING REQUESTS")
print("=" * 60)

# List all users with host profiles
print("\n1. USERS WITH HOST PROFILES:")
hosts = Host.objects.all()
for host in hosts:
    print(f"   - {host.user.email} (ID: {host.id})")

# List all events
print("\n2. ALL EVENTS IN DATABASE:")
events = Event.objects.all()
if events.exists():
    for event in events:
        print(f"   - [{event.id}] {event.title}")
        print(f"     Organizer Email: {event.organizer_email}")
        print(f"     Status: {event.status}")
        print(f"     Host FK: {event.host}")
        print()
else:
    print("   No events found in database!")

# Test the query used by host_booking_requests
print("\n3. TESTING QUERIES:")
for host in hosts:
    user_email = host.user.email
    print(f"\n   Testing for user: {user_email}")

    # Query 1: Filter by organizer_email (what we're using now)
    events_by_email = Event.objects.filter(organizer_email=user_email)
    print(f"   - By organizer_email: {events_by_email.count()} events")

    # Query 2: Filter by host FK (old method)
    events_by_host = Event.objects.filter(host=host)
    print(f"   - By host FK: {events_by_host.count()} events")

    if events_by_email.exists():
        print("   Events found:")
        for evt in events_by_email:
            print(f"     - [{evt.id}] {evt.title} (Status: {evt.status})")

print("\n" + "=" * 60)
print("DEBUG COMPLETE")
print("=" * 60)
