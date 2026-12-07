// same class as 01, but the imported type comes from a module without arktype
import React from "react"
import type { Plain } from "../plain"

interface Props {
	shape: Plain
	label: string
}

export class Panel extends React.Component<Props> {
	render() {
		const { label } = this.props
		return label
	}
}
