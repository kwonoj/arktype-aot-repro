import React from "react"
import type { Shape } from "../schemas"

interface Props {
	shape: Shape
	label: string
}

class Panel extends React.Component<Props> {
	render() {
		const { label } = this.props
		return label
	}
}

export { Panel }
