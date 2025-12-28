<script lang="ts">
	import * as Table from "$lib/components/ui/table/index.js";
	import { Button, buttonVariants } from "$lib/components/ui/button/index.js";
	import * as Dialog from "$lib/components/ui/dialog/index.js";
	import { Input } from "$lib/components/ui/input/index.js";
	import { Label } from "$lib/components/ui/label/index.js";

	import type { PageProps } from "./$types";
	let { data }: PageProps = $props();
	let isCreating = $state(false);
	import { enhance } from '$app/forms';

</script>
<Button onclick={() => (isCreating = true)}>Anotha one</Button>
<Table.Root>
	<Table.Caption>A list of your recent invoices.</Table.Caption>
	<Table.Header>
		<Table.Row>
			<Table.Head>Name</Table.Head>
			<Table.Head>Price</Table.Head>
			<Table.Head>CPU</Table.Head>
			<Table.Head>RAM</Table.Head>
		</Table.Row>
	</Table.Header>
	<Table.Body>
		{#each data.listings as listing (listing)}
			<Table.Row>
				<Table.Cell>{listing.name}</Table.Cell>
				<Table.Cell>{listing.price}</Table.Cell>
				<Table.Cell>{listing.cpus.manufacturer} {listing.cpus.name}</Table.Cell>
				<Table.Cell>{listing.ram}</Table.Cell>
			</Table.Row>
		{/each}
	</Table.Body>
<!--	<Table.Footer>
		<Table.Row>
			<Table.Cell colspan={3}>Total</Table.Cell>
			<Table.Cell class="text-end">$2,500.00</Table.Cell>
		</Table.Row>
	</Table.Footer> -->
</Table.Root>

<Dialog.Root bind:open={isCreating}>
		<Dialog.Content class="sm:max-w-[425px]">
			<Dialog.Header>
				<Dialog.Title>Edit profile</Dialog.Title>
				<Dialog.Description>
					Make changes to your profile here. Click save when you&apos;re done.
				</Dialog.Description>
			</Dialog.Header>
			<form method="POST" action="?/newLink" use:enhance>
			<div class="grid gap-4">
				<div class="grid gap-3">
					<Label for="listingName">Gimme a Link</Label>
					<Input id="listingName" name="link" placeholder="https://www.ebay.com/itm/177690441164" required />
				</div>
<!--				<div class="grid gap-3">-->
<!--					<Label for="listingPrice">Price</Label>-->
<!--					<Input id="listingPrice" name="price" placeholder="47.63" type="number" required />-->
<!--				</div>-->
<!--				<div class="grid gap-3">-->
<!--					<Label for="listingCPU">CPU</Label>-->
<!--					<Input id="listingCPU" name="cpu" placeholder="i5-4570T" required />-->
<!--				</div>-->
<!--				<div class="grid gap-3">-->
<!--					<Label for="listingPrice">RAM (GB)</Label>-->
<!--					<Input id="listingPrice" name="price" placeholder="8" />-->
<!--				</div>-->
			</div>
			<Dialog.Footer>
				<Dialog.Close class={buttonVariants({ variant: "outline" })}
				>Cancel</Dialog.Close
				>
				<Button type="submit">Submit</Button>
			</Dialog.Footer>
			</form>
		</Dialog.Content>
</Dialog.Root>