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

export const a = <List items={items} render={item => item.label} />
export const b = <List items={items} render={item => item.message} />
export const c = <List items={items} render={item => item.to} />
export const d = <List items={items} render={item => item.readonly} />
