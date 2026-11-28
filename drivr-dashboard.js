
import { supabase } from './supabase.js';

// Check whether the driver is logged in
const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

if (sessionError || !sessionData.session) {
    window.location.replace('login.html');
} else {
    loadDriverRequests();
}

// Load booking requests assigned to this driver
async function loadDriverRequests() {
    const requestsContainer =
        document.getElementById('driverRequests');

    requestsContainer.textContent = 'Loading booking requests...';

    const { data: requests, error } = await supabase
        .from('driver_booking_requests')
        .select(`
            id,
            request_status,
            created_at,
            customer_bookings (
                customer_name,
                vehicle_type,
                service_purpose,
                pickup_location,
                destination
            )
        `)
        .order('created_at', { ascending: false });

    if (error) {
        console.error(error);
        requestsContainer.textContent =
            'Could not load booking requests.';
        return;
    }

    requestsContainer.replaceChildren();

    if (!requests || requests.length === 0) {
        requestsContainer.textContent =
            'You have no booking requests yet.';
        return;
    }

    requests.forEach(request => {
        const booking = request.customer_bookings;

        if (!booking) return;

        const card = document.createElement('div');

        const heading = document.createElement('h3');
        heading.textContent = 'Booking Request';

        const details = [
            `Customer: ${booking.customer_name}`,
            `Vehicle: ${booking.vehicle_type}`,
            `Service: ${booking.service_purpose}`,
            `Pickup: ${booking.pickup_location}`,
            `Destination: ${booking.destination}`,
            `Status: ${request.request_status}`
        ];

        card.appendChild(heading);

        details.forEach(detail => {
            const paragraph = document.createElement('p');
            paragraph.textContent = detail;
            card.appendChild(paragraph);
        });

        if (request.request_status === 'pending') {
            const acceptButton = document.createElement('button');
            acceptButton.textContent = 'ACCEPT REQUEST';

            acceptButton.addEventListener('click', () => {
                respondToRequest(request.id, 'accepted');
            });

            const declineButton = document.createElement('button');
            declineButton.textContent = 'DECLINE REQUEST';

            declineButton.addEventListener('click', () => {
                respondToRequest(request.id, 'declined');
            });

            card.appendChild(acceptButton);
            card.appendChild(declineButton);
        }

        requestsContainer.appendChild(card);
    });
}

// Accept or decline a booking request
async function respondToRequest(requestId, response) {
    const { error } = await supabase.rpc(
        'respond_to_booking_request',
        {
            request_id: requestId,
            driver_response: response
        }
    );

    if (error) {
        console.error(error);
        alert('Could not update your response. Please try again.');
        return;
    }

    alert(`Your response has been recorded: ${response}.`);

    loadDriverRequests();
}

// Log out
document.getElementById('logoutBtn').addEventListener('click', async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
        alert('Could not log out. Please try again.');
        return;
    }

    window.location.replace('login.html');
});
