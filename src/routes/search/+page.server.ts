import type { PageServerLoad } from './$types';
import type { Actions } from './$types';
import { AhoCorasick } from '@monyone/aho-corasick';
import * as jsdom from 'jsdom';
const { JSDOM } = jsdom;
const { DOMParser } = new JSDOM().window;

import processors from '../../../processors.json';

// 1. Declare a module-level variable to hold the instance
let instance: AhoCorasick | null = null;
function getMatcher() {
	if (!instance) {
		instance = new AhoCorasick(processors);
	}
	return instance;
}

export const actions = {
	newLink: async (event) => {
		const formData = await event.request.formData();
		const link = formData.get('link') as string;
		// get the item id out of the link
		// contact the ebay api to get the item details
		// concat the title and description with a space in between
		// run the matcher on it, see if we get any hits
		//const cpu = matcher.matchInText(title + ' ' + description).map(match => match.keyword)[0] || 'Not Found';
		const cpu = "i5-12400F" // fuck you ebay let me use your apis now
		const ram = "0"
		const storage = "0"
		console.log(cpu);
	}
} satisfies Actions;

export const load: PageServerLoad = async ({ locals }) => {
	// get listings where the user_id is ours
	const { data } = await locals.supabase.from('listings').select('*, cpus(name,manufacturer)');
	return {
		listings: data!
	}
}