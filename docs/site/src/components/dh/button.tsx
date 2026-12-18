// @ts-nocheck
import "./button.css";
export function Button({ children, ...props }) {
    return (<button class="dh-button" type="button" {...props}>
      {children}
    </button>);
}
