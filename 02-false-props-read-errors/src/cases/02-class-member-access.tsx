import React from "react"
import { type Shape } from "../schemas"

interface Props {
	shape: Shape
	label: string
}

export class Panel extends React.Component<Props> {
	render() {
		return this.props.label
	}
}
