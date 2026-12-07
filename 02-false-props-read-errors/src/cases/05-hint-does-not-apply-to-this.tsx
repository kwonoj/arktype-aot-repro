// the hint says "annotate it with its type"; these are attempts to do that
import React from "react"
import type { Shape } from "../schemas"

interface Props {
	shape: Shape
	label: string
}

export class Panel extends React.Component<Props> {
	thisParameter(this: Panel) {
		return this.props.label
	}
	annotatedConst() {
		const props: Props = this.props
		return props.label
	}
	cast() {
		return (this.props as Props).label
	}
}
