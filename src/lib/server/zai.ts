// z-ai-web-dev-sdk singleton — server-side only.
// NEVER import this from a client component.
import ZAI from "z-ai-web-dev-sdk";

type ZaiInstance = Awaited<ReturnType<typeof ZAI.create>>;

let _zai: ZaiInstance | null = null;
let _pending: Promise<ZaiInstance> | null = null;

export async function getZai(): Promise<ZaiInstance> {
  if (_zai) return _zai;
  if (!_pending) {
    _pending = ZAI.create().then((z) => {
      _zai = z;
      _pending = null;
      return z;
    });
  }
  return _pending;
}
