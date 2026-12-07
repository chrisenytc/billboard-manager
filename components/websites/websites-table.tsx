import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { WebsiteRowActions } from "@/components/websites/website-dialogs";
import type { WebsiteListItem } from "@/db/websites";

export function WebsitesTable({ websites }: { websites: WebsiteListItem[] }) {
  return (
    <Card className="gap-0 bg-[radial-gradient(90%_80%_at_100%_0%,rgba(52,211,153,0.14),transparent_52%)] py-0 ring-emerald-400/25">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="px-4">Name</TableHead>
            <TableHead className="px-4">Domain</TableHead>
            <TableHead className="px-4 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {websites.map((website) => (
            <TableRow key={website.id}>
              <TableCell className="px-4 font-medium whitespace-normal">
                {website.name}
              </TableCell>
              <TableCell className="px-4 font-mono break-all whitespace-normal text-foreground/80">
                {website.domain}
              </TableCell>
              <TableCell className="px-4">
                <WebsiteRowActions website={website} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
