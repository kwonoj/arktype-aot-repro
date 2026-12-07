// same class as 01, without the import from the module that exports a Type
import React from "react"

interface Props {
	label: string
}

export class Panel extends React.Component<Props> {
	render() {
		const { label } = this.props
		return label
	}
}
