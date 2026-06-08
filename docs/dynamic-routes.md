Source: https://nextjs.org/docs/app/building-your-application/routing/dynamic-routes

## Dynamic Routes in Next.js

A Dynamic Segment is created by wrapping a folder name in square brackets:
[folderName]. For example, a blog could include the route app/blog/[slug]/page.js
where [slug] is the Dynamic Segment for blog posts.

```tsx
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return <div>My Post: {slug}</div>
}
```

## How this project uses dynamic routes

In DocVault, the editor lives at app/docs/[id]/page.tsx. When a user navigates
to an address like /docs/abc123, Next.js extracts abc123 as the id param.
The page receives it via the params prop, uses it to call getDocument(id) against
IndexedDB, and either renders the document or shows a "Document not found" message
if no match exists.
