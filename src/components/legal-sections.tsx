import { Panel } from "@/components/ui";

export function LegalSections({
  sections,
}: {
  sections: readonly { title: string; body: string }[];
}) {
  return (
    <div className="mt-8 grid max-w-3xl gap-4">
      {sections.map((section) => (
        <Panel key={section.title}>
          <h2 className="font-serif text-2xl text-forest-950">{section.title}</h2>
          <p className="mt-3 text-sm leading-relaxed text-forest-900">{section.body}</p>
        </Panel>
      ))}
    </div>
  );
}
