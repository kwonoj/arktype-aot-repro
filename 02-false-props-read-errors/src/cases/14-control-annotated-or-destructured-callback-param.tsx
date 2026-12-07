import type { Shape } from "../schemas"

interface Item {
	shape: Shape
	label: string
	message: string
	to: string
	readonly: boolean
}

declare const List: (props: {
	items: Item[]
	render: (item: Item) => unknown
}) => null
declare const items: Item[]

export const a = <List items={items} render={(item: Item) => item.label} />
export const b = (
	<List items={items} render={({ message, to, readonly }) => [message, to, readonly]} />
)
// not a member name of an arktype Type
export const c = <List items={items} render={item => item.shape} />
// a plain array callback, not a JSX attribute
export const d = items.map(item => item.label)
// a component whose props type the build can read from source
function LocalList(props: { items: Item[]; render: (item: Item) => unknown }) {
	return null
}
export const e = <LocalList items={items} render={item => item.label} />
