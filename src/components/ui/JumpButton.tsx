import { useInputStore } from '../../stores/inputStore';
import { JumpIcon } from './Icons';

export function JumpButton() {
  const requestJump = useInputStore((state) => state.requestJump);
  const releaseJump = useInputStore((state) => state.releaseJump);

  return (
    <button
      type="button"
      className="jump-button"
      aria-label="Jump"
      onPointerDown={(event) => {
        event.preventDefault();
        requestJump();
      }}
      onPointerUp={releaseJump}
      onPointerCancel={releaseJump}
      onPointerLeave={releaseJump}
      onContextMenu={(event) => event.preventDefault()}
    >
      <JumpIcon />
      <span>JUMP</span>
    </button>
  );
}
