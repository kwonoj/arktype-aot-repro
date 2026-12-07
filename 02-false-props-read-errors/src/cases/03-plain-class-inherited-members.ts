// no React and no JSX: any member that the class body does not declare
import type { Shape } from "../schemas"

class Base<T> {
	props!: T
	label = ""
	message = ""
	to = ""
	readonly = false
	default = 0
}

export class Widget extends Base<{ shape: Shape; title: string }> {
	title() {
		return this.props.title
	}
	other() {
		return [this.label, this.message, this.to, this.readonly, this.default]
	}
}
