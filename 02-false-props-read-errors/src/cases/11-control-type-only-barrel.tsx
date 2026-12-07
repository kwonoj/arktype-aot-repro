// same class as 01, but the type comes through `export type { Shape } from "./schemas"`
import React from "react"
import type { Shape } from "../barrel"

interface Props {
	shape: Shape
	label: string
}

export class Panel extends React.Component<Props> {
	render() {
		const { label } = this.props
		return label
	}
}
