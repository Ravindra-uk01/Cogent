export type PermissionResult =
	{ behavior: "allow" } | { behavior: "deny"; message: string };

// Asked before any tool that is not readOnly.
export type CanUseTool = (
	name: string,
	input: Record<string, unknown>,
) => Promise<PermissionResult>;

export const allowAll: CanUseTool = async () => ({ behavior: "allow" });
export const denyAll: CanUseTool = async (name) => ({
	behavior: "deny",
	message: `Permission denied: ${name} needs the --yolo flag`,
});
