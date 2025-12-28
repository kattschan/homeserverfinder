import { json, type RequestHandler } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import crypto from 'node:crypto';

// CONFIGURATION
const VERIFICATION_TOKEN = env.VERIFICATION_TOKEN;
const ENDPOINT = env.EBAY_ENDPOINT_URL; // e.g. https://your-domain.com/api/ebay-deletion
const EBAY_CLIENT_ID = env.EBAY_CLIENT_ID;
const EBAY_CLIENT_SECRET = env.EBAY_CLIENT_SECRET;

/**
 * GET: Handle eBay Challenge Code Verification
 */
export const GET: RequestHandler = async ({ url }) => {
	const challengeCode = url.searchParams.get('challenge_code');

	if (!challengeCode || !VERIFICATION_TOKEN || !ENDPOINT) {
		return new Response('Missing configuration or challenge_code', { status: 500 });
	}

	try {
		// Create the hash: SHA256(challengeCode + verificationToken + endpoint)
		const hash = crypto.createHash('sha256');
		hash.update(challengeCode);
		hash.update(VERIFICATION_TOKEN);
		hash.update(ENDPOINT);
		const challengeResponse = hash.digest('hex');

		return json({ challengeResponse }, { status: 200 });
	} catch (error) {
		console.error('eBay Challenge Error:', error);
		return new Response('Internal Server Error', { status: 500 });
	}
};

/**
 * POST: Handle Account Deletion Notification
 */
export const POST: RequestHandler = async ({ request }) => {
	try {
		// 1. Get and decode the X-EBAY-SIGNATURE header
		const xEbaySignature = request.headers.get('x-ebay-signature');
		if (!xEbaySignature) {
			return new Response('Missing X-Ebay-Signature header', { status: 400 });
		}

		const decodedSignature = JSON.parse(Buffer.from(xEbaySignature, 'base64').toString('utf-8'));
		const kid = decodedSignature.kid;
		const signature = decodedSignature.signature;

		// 2. Fetch the Public Key from eBay
		const publicKeyRaw = await getEbayPublicKey(kid);
		if (!publicKeyRaw) {
			return new Response('Failed to retrieve public key', { status: 500 });
		}

		// 3. Verify the Signature
		// Format the key as PEM if it isn't already (standard Node crypto needs PEM framing)
		const publicKeyPem = formatPublicKey(publicKeyRaw);

		// Get the raw body buffer for verification (important: do not parse JSON yet)
		const arrayBuffer = await request.arrayBuffer();
		const bodyBuffer = Buffer.from(arrayBuffer);

		const verifier = crypto.createVerify('sha1');
		verifier.update(bodyBuffer);
		const signatureBuffer = Buffer.from(signature, 'base64');

		const isValid = verifier.verify(publicKeyPem, signatureBuffer);

		if (!isValid) {
			console.warn('eBay Signature Verification Failed');
			return new Response(null, { status: 412 }); // Precondition Failed
		}

		// 4. Process the Deletion
		// Now it is safe to parse the body
		const payload = JSON.parse(bodyBuffer.toString('utf-8'));

		// TODO: Implement your database deletion logic here using payload
		console.log('Processing deletion for:', payload);

		return new Response(null, { status: 200 });

	} catch (error) {
		console.error('eBay Notification Error:', error);
		return new Response('Internal Server Error', { status: 500 });
	}
};

/**
 * Fetches the OAuth token using Client Credentials grant
 */
async function getOAuthToken(): Promise<string | null> {
	const authHeader = Buffer.from(`${EBAY_CLIENT_ID}:${EBAY_CLIENT_SECRET}`).toString('base64');

	try {
		const res = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded',
				'Authorization': `Basic ${authHeader}`
			},
			body: 'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope'
		});

		if (!res.ok) throw new Error(`Auth failed: ${res.statusText}`);

		const data = await res.json();
		return data.access_token;
	} catch (e) {
		console.error('Error fetching OAuth token:', e);
		return null;
	}
}

/**
 * Fetches the specific Public Key needed to verify the signature
 */
async function getEbayPublicKey(kid: string): Promise<string | null> {
	const token = await getOAuthToken();
	if (!token) return null;

	try {
		const res = await fetch(`https://api.ebay.com/commerce/notification/v1/public_key/${kid}`, {
			headers: {
				'Authorization': `Bearer ${token}`
			}
		});

		if (!res.ok) throw new Error(`Key fetch failed: ${res.statusText}`);

		const data = await res.json();
		return data.key;
	} catch (e) {
		console.error('Error fetching public key:', e);
		return null;
	}
}

/**
 * Formats the raw eBay key into valid PEM format
 */
function formatPublicKey(key: string): string {
	// If it already has headers, return it
	if (key.includes('-----BEGIN PUBLIC KEY-----')) return key;

	// Otherwise, ensure it has the correct PEM headers and newlines
	// eBay keys typically come as a raw string that needs headers
	// The Python code manually sliced it; Node is usually more forgiving with formatting
	// but explicit headers are safer.
	return `-----BEGIN PUBLIC KEY-----\n${key}\n-----END PUBLIC KEY-----`;
}