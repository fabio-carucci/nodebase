"use client";

import { CopyIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCredentialsByType } from "@/features/credentials/hooks/use-credentials";
import { CredentialType } from "@/generated/prisma/enums";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  credentialId?: string;
  onCredentialChange: (credentialId: string) => void;
}

export const StripeDialog = ({
  open,
  onOpenChange,
  credentialId,
  onCredentialChange,
}: Props) => {
  const params = useParams();
  const { data: credentials, isLoading: isLoadingCredentials } =
    useCredentialsByType(CredentialType.STRIPE);
  const workflowId = params.workflowId as string;

  // Construct the webhook URL
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const webhookUrl = `${baseUrl}/api/webhooks/stripe?workflowId=${workflowId}`;

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      toast.success("Webhook URL copied to clipboard!");
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Stripe Trigger Configuration</DialogTitle>
          <DialogDescription>
            Configure this webhook URL in your Stripe's Dashboard to trigger
            this workflow on payment events.
          </DialogDescription>
          <p className="text-sm text-muted-foreground">
            Webhook triggers run on the Pro plan. On Free, calls to this URL are
            refused and the workflow does not start.
          </p>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="stripe-credential">Signing secret</Label>
            <Select
              value={credentialId ?? ""}
              onValueChange={onCredentialChange}
              disabled={isLoadingCredentials || !credentials?.length}
            >
              <SelectTrigger id="stripe-credential" className="w-full">
                <SelectValue placeholder="Select a Stripe credential" />
              </SelectTrigger>
              <SelectContent>
                {credentials?.map((credential) => (
                  <SelectItem key={credential.id} value={credential.id}>
                    {credential.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              Paste the endpoint&apos;s signing secret (whsec_…) as a Stripe
              credential. Events without a valid signature are rejected.
              {!isLoadingCredentials && !credentials?.length && (
                <>
                  {" "}
                  <Link
                    href="/credentials/new"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline"
                  >
                    Add one
                  </Link>
                </>
              )}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="webhook-url">Webhook URL</Label>
            <div className="flex gap-2">
              <Input
                id="webhook-url"
                value={webhookUrl}
                readOnly
                className="font-mono text-sm"
              />
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={copyToClipboard}
              >
                <CopyIcon className="size-4" />
              </Button>
            </div>
          </div>

          <div className="rounded-lg bg-muted p-4 space-y-2">
            <h4 className="font-medium text-sm">Setup instructions</h4>
            <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
              <li>Open your Stripe dashboard</li>
              <li>Go to developers → Webhooks</li>
              <li>Click "Add endpoint"</li>
              <li>Paste the webhook URL above</li>
              <li>
                Select event to listen for (e.g. `payment_intent.created`)
              </li>
              <li>Save and copy the signing secret into a Stripe credential</li>
            </ol>
            <p className="text-sm text-muted-foreground">
              To try it locally, run{" "}
              <code className="rounded bg-background px-1 py-0.5">
                stripe listen --forward-to {webhookUrl}
              </code>{" "}
              and use the secret it prints.
            </p>
          </div>

          <div className="rounded-lg bg-muted p-4 space-y-2">
            <h4 className="font-medium text-sm">Available Variables</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>
                <code className="bg-background px-1 py-0.5 rounded">
                  {"{{stripe.eventType}}"}
                </code>{" "}
                - Event type, e.g. payment_intent.succeeded
              </li>
              <li>
                <code className="bg-background px-1 py-0.5 rounded">
                  {"{{stripe.raw.amount}}"}
                </code>{" "}
                - Amount, in the smallest currency unit
              </li>
              <li>
                <code className="bg-background px-1 py-0.5 rounded">
                  {"{{stripe.raw.currency}}"}
                </code>{" "}
                - Currency code
              </li>
              <li>
                <code className="bg-background px-1 py-0.5 rounded">
                  {"{{stripe.raw.customer}}"}
                </code>{" "}
                - Customer ID
              </li>
              <li>
                <code className="bg-background px-1 py-0.5 rounded">
                  {"{{json stripe}}"}
                </code>{" "}
                - The whole event as JSON
              </li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
