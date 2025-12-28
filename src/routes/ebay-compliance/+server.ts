// src/routes/api/ebay-webhook/+server.js
import { json } from '@sveltejs/kit';
import {
	EBAY_CLIENT_ID,
	EBAY_CLIENT_SECRET,
	EBAY_DEV_ID,
	EBAY_VERIFICATION_TOKEN,
	EBAY_ENDPOINT_URL
} from '$env/static/private';
// The SDK is a CommonJS module, so we might need a default import depending on your setup
import EventNotificationSDK from 'event-notification-nodejs-sdk';

// 1. Configure the SDK
const config = {
	PRODUCTION: {
		clientId: EBAY_CLIENT_ID,
		clientSecret: EBAY_CLIENT_SECRET,
		devId: EBAY_DEV_ID,
		baseUrl: 'api.ebay.com', // Use 'api.sandbox.ebay.com' for sandbox
		env: 'PRODUCTION'
	},
	// The endpoint URL you registered in eBay Portal
	endpoint: EBAY_ENDPOINT_URL,
	verificationToken: EBAY_VERIFICATION_TOKEN
};

const ENVIRONMENT = 'PRODUCTION'; // Change to 'SANDBOX' for testing

// 2. Handle the Verification Challenge (GET)
export async function GET({ url }) {
	const challengeCode = url.searchParams.get('challenge_code');

	if (!challengeCode) {
		return new Response('Missing challenge_code', { status: 400 });
	}

	try {
		// Calculate the challenge response using the SDK
		const challengeResponse = EventNotificationSDK.validateEndpoint(
			challengeCode,
			config
		);

		// eBay expects a JSON response with the challengeResponse field
		return json({ challengeResponse }, { status: 200 });

	} catch (error) {
		console.error('eBay Verification Failed:', error);
		return new Response('Verification failed', { status: 500 });
	}
}

// 3. Handle the Notification Payload (POST)
export async function POST({ request }) {
	try {
		// Get the signature header
		const signature = request.headers.get('x-ebay-signature');
		if (!signature) {
			return new Response('Missing x-ebay-signature', { status: 400 });
		}

		// Get the body content
		const body = await request.json();

		// Verify the signature and process the message
		// The SDK validates the signature against the body
		const responseCode = await EventNotificationSDK.process(
			body,
			signature,
			config,
			ENVIRONMENT
		);

		if (responseCode === 204) {
			if (body.metadata?.topic === 'MARKETPLACE_ACCOUNT_DELETION') {
				const username = body.notification?.data?.username;
				return new Response(`Account deletion request received for user: ${username}`, { status: 200 });
			}

			return new Response(null, { status: 204 });
		} else {
			// SDK returned a non-success code (e.g. signature mismatch)
			console.error('eBay SDK rejected the signature');
			return new Response('Signature validation failed', { status: 412 });
		}

	} catch (error) {
		console.error('Error processing eBay notification:', error);
		return new Response('Internal Server Error', { status: 500 });
	}
}