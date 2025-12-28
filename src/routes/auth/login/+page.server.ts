import type { PageServerLoad } from './$types';
import type { Actions } from './$types';
import { fail, redirect } from '@sveltejs/kit';
export const actions: Actions  = {
	login: async ({request, locals}) => {
		const formData = await request.formData();
		const email = formData.get('email') as string;
		const password = formData.get('password') as string;
		const { error, data } = await locals.supabase.auth.signInWithPassword({ email, password });
		if (error) {
			console.log('Error logging in:', error.message);
			return fail(400, { message: error.message });
		}
		// redirect to home
		return redirect(303, '/');
	}
} satisfies Actions;