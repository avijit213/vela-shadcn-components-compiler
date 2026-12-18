// @ts-nocheck
import "./ai-orb.css";
/* state is "idle", "listening" or "thinking". The colour follows --dh-accent,
   and the size follows the font-size of whatever the orb sits in.

   <AiOrb state="thinking" /> */
export function AiOrb({ state = "idle", label = "Assistant", ...props }) {
    return (<button class="dh-orb" type="button" data-state={state} aria-label={label + ", " + state} {...props}>
      <span class="dh-orb-ball">
        <i />
        <i />
        <i />
      </span>
    </button>);
}
