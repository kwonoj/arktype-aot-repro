// the only form of "annotate it" that was found to work for `this`
import React from "react"
import type { Shape } from "../schemas"

interface Props {
	shape: Shape
	label: string
}

export class Panel extends React.Component<Props> {
	render() {
		const self: Panel = this
		return self.props.label
	}
}
