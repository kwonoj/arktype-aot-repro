// the class body declares and assigns `props` itself
import type { Shape } from "../schemas"

interface Props {
	shape: Shape
	title: string
}

export class Widget {
	props: Props
	constructor(props: Props) {
		this.props = props
	}
	title() {
		return this.props.title
	}
}
