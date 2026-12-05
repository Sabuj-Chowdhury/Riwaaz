import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { RiwaazLogo } from "@/components/brand/riwaaz-logo";
import { Container } from "@/components/shared/container";
import { EmptyState } from "@/components/shared/empty-state";
import { Price } from "@/components/shared/price";
import { ProductCard } from "@/components/shared/product-card";
import { HomePageSkeleton, ProductGridSkeleton } from "@/components/skeletons/product-skeletons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { ProductCard as ProductCardType } from "@/types/api";

export const metadata: Metadata = {
  title: "Design System",
  robots: { index: false, follow: false },
};

const swatches = [
  ["Ink", "#0A0A0A", "text, primary, footer"],
  ["Body", "#545454", "secondary copy"],
  ["Faint", "#A1A1A1", "placeholder, meta"],
  ["Line", "#EBE8E2", "hairlines, borders"],
  ["Cream", "#FBF7F0", "loader, soft surfaces"],
  ["Cream deep", "#F5F0E8", "image wells"],
] as const;

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24">
      <div className="border-b border-line pb-3">
        <h2 id={`${id}-heading`} className="text-2xl leading-7">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm leading-6 text-body">{description}</p>
        ) : null}
      </div>
      <div className="pt-5">{children}</div>
    </section>
  );
}

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`border border-line bg-white p-5 ${className}`}>{children}</div>
  );
}

const demoProducts: ProductCardType[] = [
  {
    _id: "demo-aariz",
    name: "Aariz",
    slug: "aariz",
    price: 28500,
    images: ["/images/dummy/products/aariz/01.jpg", "/images/dummy/products/aariz/02.jpg"],
    collections: [{ _id: "demo-new", name: "New Arrivals", slug: "new-arrivals" }],
    stockStatus: "IN_STOCK",
    sizes: ["S", "M", "L"],
    isFeatured: true,
  },
  {
    _id: "demo-faras",
    name: "Faras",
    slug: "faras",
    price: 26500,
    images: ["/images/dummy/products/faras/01.jpg"],
    collections: [{ _id: "demo-new", name: "New Arrivals", slug: "new-arrivals" }],
    stockStatus: "IN_STOCK",
    sizes: ["S", "M", "L"],
    isFeatured: false,
  },
  {
    _id: "demo-rihan",
    name: "Rihan",
    slug: "rihan",
    price: 24500,
    images: ["/images/dummy/products/rihan/01.jpg"],
    collections: [{ _id: "demo-new", name: "New Arrivals", slug: "new-arrivals" }],
    stockStatus: "OUT_OF_STOCK",
    sizes: ["S", "M", "L"],
    isFeatured: false,
  },
];

export default function DesignPage() {

  return (
    <main className="pb-20">
      <Container className="space-y-14 py-10 lg:py-14">
        <header className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
          <div>
            <RiwaazLogo variant="lockup" width={120} />
            <p className="mt-5 text-sm uppercase tracking-[0.25em] text-body">
              Riwaaz internal
            </p>
            <h1 className="mt-2 text-4xl leading-10 sm:text-5xl">Design system</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-body">
              Foundation tokens, brand marks and shared primitives. This page is
              internal and is not linked from the storefront.
            </p>
          </div>
          <Link
            href="/"
            className="border-b border-current pb-0.5 text-sm transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Back to storefront
          </Link>
        </header>

        <Section
          id="brand"
          title="Brand"
          description="Wordmark, emblem and full lockup rendered from the supplied transparent PNGs. The header and footer use the lockup. The favicon variant maps to the 512px app icon."
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <div className="flex min-h-36 items-center justify-center border border-line bg-white p-6">
                <RiwaazLogo variant="wordmark" width={180} />
              </div>
              <p className="text-sm">Wordmark</p>
            </div>
            <div className="space-y-2">
              <div className="flex min-h-36 items-center justify-center border border-line bg-white p-6">
                <RiwaazLogo variant="emblem" width={64} />
              </div>
              <p className="text-sm">Emblem</p>
            </div>
            <div className="space-y-2">
              <div className="flex min-h-36 items-center justify-center border border-line bg-white p-6">
                <RiwaazLogo variant="lockup" width={112} />
              </div>
              <p className="text-sm">Lockup</p>
            </div>
            <div className="space-y-2">
              <div className="flex min-h-36 items-center justify-center border border-line bg-white p-6">
                <RiwaazLogo variant="favicon" width={48} />
              </div>
              <p className="text-sm">Favicon</p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="flex min-h-32 items-center justify-center bg-ink p-6">
              <RiwaazLogo variant="wordmark" tone="light" width={160} />
            </div>
            <div className="flex min-h-32 items-center justify-center bg-ink p-6">
              <RiwaazLogo variant="emblem" tone="light" width={56} />
            </div>
            <div className="flex min-h-32 items-center justify-center bg-ink p-6">
              <RiwaazLogo variant="lockup" tone="light" width={104} />
            </div>
          </div>
        </Section>

        <Section
          id="colour"
          title="Colour"
          description="Black, white and warm cream only. Destructive stays a semantic token, not a red surface."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {swatches.map(([label, value, usage]) => (
              <div key={label}>
                <div
                  className="h-24 border border-line"
                  style={{ backgroundColor: value }}
                />
                <p className="mt-2 text-sm font-medium">{label}</p>
                <p className="text-xs uppercase tracking-wide text-body">{value}</p>
                <p className="text-xs text-faint">{usage}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section
          id="type"
          title="Typography"
          description="Instrument Serif for storefront headings, Switzer for body and admin. Display serif stays normal weight; tracking stays restrained."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel className="space-y-4">
              <p className="text-4xl leading-tight">The Riwaaz edit</p>
              <p className="text-3xl leading-9">New Arrivals</p>
              <p className="text-2xl leading-7">Festive Edit</p>
              <p className="text-xl leading-6">Signature</p>
              <Separator />
              <p className="text-base leading-6">
                A quiet statement piece cut from hand-loomed cotton silk.
              </p>
              <p className="text-sm leading-6 text-body">
                Body copy at 14px. Delivery across Bangladesh within 3–5 working
                days.
              </p>
              <p className="text-xs uppercase tracking-[0.18em] text-faint">
                Meta label / 12px
              </p>
            </Panel>
            <Panel className="space-y-4">
              <p className="font-sans text-base leading-6">
                Admin uses the system sans stack so dense tables and forms stay
                legible.
              </p>
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-faint">Page container</p>
                  <p>max-w-page · 1440px</p>
                </div>
                <div>
                  <p className="text-faint">Header</p>
                  <p>64 mobile · 84 desktop</p>
                </div>
                <div>
                  <p className="text-faint">Home hero</p>
                  <p>648 mobile · 100svh desktop</p>
                </div>
                <div>
                  <p className="text-faint">Touch target</p>
                  <p>44px minimum</p>
                </div>
              </div>
            </Panel>
          </div>
        </Section>

        <Section
          id="buttons"
          title="Buttons"
          description="Black primary, thin outline secondary. Mobile heights meet the 44px touch target; desktop compacts to 36px. Destructive is neutral ink with a semantic variant name."
        >
          <Panel className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button>Primary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="link">Link</Button>
              <Button variant="destructive">Destructive</Button>
              <Button disabled>Disabled</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small</Button>
              <Button size="lg">Large</Button>
              <Button size="icon" aria-label="Add to cart">
                <ShoppingBag />
              </Button>
              <Button size="icon-sm" variant="outline" aria-label="Search">
                <ShoppingBag />
              </Button>
              <Button size="icon-lg" variant="outline" aria-label="Menu">
                <ShoppingBag />
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="outline">Outline</Badge>
              <Badge variant="destructive">Hidden</Badge>
              <Badge variant="ghost">Ghost</Badge>
            </div>
          </Panel>
        </Section>

        <Section
          id="forms"
          title="Forms"
          description="Labels, inputs, selects, checkboxes and switches. Every control shows a visible focus ring and a disabled state."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="ds-name">Full name</Label>
                <Input id="ds-name" placeholder="e.g. Ayaan Rahman" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ds-email">Email</Label>
                <Input id="ds-email" type="email" placeholder="you@example.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ds-city">City</Label>
                <Select defaultValue="dhaka">
                  <SelectTrigger id="ds-city" className="w-full">
                    <SelectValue placeholder="Select a city" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dhaka">Dhaka</SelectItem>
                    <SelectItem value="chattogram">Chattogram</SelectItem>
                    <SelectItem value="sylhet">Sylhet</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="ds-note">Delivery note</Label>
                <Textarea id="ds-note" placeholder="Apartment, floor, landmark" />
              </div>
            </Panel>

            <Panel className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="ds-search">Search</Label>
                <InputGroup>
                  <InputGroupAddon>
                    <InputGroupText>Search</InputGroupText>
                  </InputGroupAddon>
                  <InputGroupInput id="ds-search" placeholder="Panjabi, festive…" />
                </InputGroup>
              </div>
              <div className="flex items-center gap-3">
                <Checkbox id="ds-stock" defaultChecked />
                <Label htmlFor="ds-stock">In stock only</Label>
              </div>
              <div className="flex items-center gap-3">
                <Checkbox id="ds-disabled" disabled />
                <Label htmlFor="ds-disabled" className="opacity-50">
                  Disabled checkbox
                </Label>
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="ds-publish">Auto-publish reviews</Label>
                  <p className="mt-1 text-xs leading-5 text-body">
                    Admin can hide or delete afterwards.
                  </p>
                </div>
                <Switch id="ds-publish" defaultChecked />
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="ds-hidden">Hide product</Label>
                  <p className="mt-1 text-xs leading-5 text-body">
                    Hidden products leave the storefront.
                  </p>
                </div>
                <Switch id="ds-hidden" />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button>Save</Button>
                <Button variant="outline">Cancel</Button>
                <Button variant="destructive">Delete</Button>
              </div>
            </Panel>
          </div>
        </Section>

        <Section
          id="overlays"
          title="Tabs and overlays"
          description="Tabs for details and reviews, dialogs for focused forms, alert dialogs for irreversible actions. All focus management comes from Radix."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel>
              <Tabs defaultValue="details">
                <TabsList variant="line">
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="reviews">Reviews (8)</TabsTrigger>
                  <TabsTrigger value="delivery">Delivery</TabsTrigger>
                </TabsList>
                <TabsContent value="details" className="pt-4 text-sm leading-6 text-body">
                  Hand-loomed cotton silk, relaxed fit, mother-of-pearl buttons.
                  Dry clean only.
                </TabsContent>
                <TabsContent value="reviews" className="pt-4 text-sm leading-6 text-body">
                  Reviews publish immediately. The admin can hide or delete a
                  review but there is no approval queue.
                </TabsContent>
                <TabsContent value="delivery" className="pt-4 text-sm leading-6 text-body">
                  Delivery across Bangladesh in 3–5 working days. Cash on
                  delivery where available.
                </TabsContent>
              </Tabs>
            </Panel>

            <Panel className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline">Open dialog</Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Edit product</DialogTitle>
                      <DialogDescription>
                        Update the name, price and stock for this piece.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="ds-product">Product name</Label>
                        <Input id="ds-product" defaultValue="Aariz Panjabi" />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="ds-price">Price</Label>
                          <Input id="ds-price" defaultValue="4,250" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="ds-stock-state">Stock</Label>
                          <Select defaultValue="in">
                            <SelectTrigger id="ds-stock-state" className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="in">In stock</SelectItem>
                              <SelectItem value="out">Pre-order</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                      </DialogClose>
                      <DialogClose asChild>
                        <Button>Save changes</Button>
                      </DialogClose>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive">Delete</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this product?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This removes the product and its images. This action
                        cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label="Cart">
                      <ShoppingBag />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Cart</TooltipContent>
                </Tooltip>
              </div>
              <Separator />
              <p className="text-sm leading-6 text-body">
                Dialog content is capped to the viewport and scrolls on small
                screens. Bottom sheets use the same focus trap.
              </p>
            </Panel>
          </div>
        </Section>

        <Section
          id="data"
          title="Price and product card"
          description="Cards run a two/three column grid on Home and two/three/four on Products. Price is tabular and formatted as BDT."
        >
          <div className="mb-4 flex flex-wrap items-baseline gap-4">
            <Price value={4250} className="text-2xl" />
            <span className="text-sm text-body">Price component / ৳ symbol</span>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            {demoProducts.map((product, index) => (
              <ProductCard
                key={product._id}
                product={product}
                priority={index === 0}
              />
            ))}
          </div>
        </Section>

        <Section
          id="states"
          title="Empty, loading and error states"
          description="Skeletons match the final layout and reserve the same space, so the loader hand-off never shifts content."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel>
              <p className="mb-4 text-sm font-medium">Empty state</p>
              <EmptyState
                icon={<ShoppingBag className="size-8" strokeWidth={1.2} />}
                title="Your cart is empty"
                description="Pieces you add will appear here. Start with the new arrivals."
                action={<Button>Shop new arrivals</Button>}
              />
            </Panel>
            <Panel>
              <p className="mb-4 text-sm font-medium">Product grid skeleton</p>
              <ProductGridSkeleton count={3} />
            </Panel>
          </div>

          <div className="mt-4 overflow-hidden border border-line">
            <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
              <p className="text-sm font-medium">Home skeleton</p>
              <code className="text-xs text-body">data-home-skeleton</code>
            </div>
            <div className="max-h-96 overflow-hidden">
              <HomePageSkeleton />
            </div>
          </div>
          <p className="mt-3 text-sm leading-6 text-body">
            The first-visit boot script adds <code>riwaaz-booting</code> to the
            html element before paint, hiding this skeleton until the preloader
            adds <code>riwaaz-loaded</code>. Reduced-motion visitors skip the
            overlay and see the skeleton immediately.
          </p>
        </Section>

        <Section
          id="accessibility"
          title="Accessibility notes"
          description="The shared layer is the place to fix this once."
        >
          <ul className="grid gap-3 text-sm leading-6 text-body sm:grid-cols-2">
            <li className="border border-line p-4">
              Interactive controls are at least 44px tall on mobile and 36px on
              desktop.
            </li>
            <li className="border border-line p-4">
              Focus-visible rings use the ink ring token at 3px with a 50% alpha.
            </li>
            <li className="border border-line p-4">
              Disabled controls reduce opacity and remove pointer events.
            </li>
            <li className="border border-line p-4">
              Global reduced-motion rules collapse transitions and animations.
            </li>
            <li className="border border-line p-4">
              Decorative skeletons are hidden from assistive technology; loading
              regions announce themselves.
            </li>
            <li className="border border-line p-4">
              Destructive actions keep semantic variant names but use ink
              surfaces, not red.
            </li>
          </ul>
        </Section>
      </Container>
    </main>
  );
}
