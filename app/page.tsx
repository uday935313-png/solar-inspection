import Image from "next/image";
import LivePanels from "./components/LivePanels";
import Scanner from "./components/Scanner";

const STEPS = [
  { title: "Take a photo", text: "An RGB camera above the panels takes a photo." },
  { title: "Check it on site", text: "A YOLO model on the Raspberry Pi decides: clean or dirty." },
  { title: "Send the result", text: "The Pi sends the result and photo. Without a network it keeps them and sends them later." },
  { title: "Plan the cleaning", text: "This page shows which panels need attention, and how sure the model is." },
];

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-page/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <a href="#top" className="flex items-center gap-2.5 font-semibold">
            <Image src="/logo.png" alt="" width={32} height={32} />
            AeroVision AI
          </a>
          <nav className="flex gap-4 text-sm text-quiet sm:gap-7">
            <a href="#panels" className="py-2 hover:text-white">Panels</a>
            <a href="#scan" className="py-2 hover:text-white">Scan</a>
            <a href="#how" className="hidden py-2 hover:text-white sm:block">How it works</a>
          </nav>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-6xl px-5">
        <section className="py-14 sm:py-20">
          <h1 className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Know which solar panels need cleaning
          </h1>
          <p className="mt-5 max-w-xl text-lg text-quiet">
            Dirt lowers the output of a solar panel. A camera and a Raspberry Pi check every panel, and this page shows
            the result.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#panels" className="rounded-lg bg-brand px-5 py-3 font-semibold text-black hover:bg-[#ffca45]">
              See the panels
            </a>
            <a href="#scan" className="rounded-lg border border-line px-5 py-3 font-semibold hover:border-quiet">
              Scan a photo
            </a>
          </div>
        </section>

        <LivePanels />
        <Scanner />

        <section id="how" className="border-t border-line py-14">
          <h2 className="text-2xl font-semibold">How it works</h2>
          <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="text-sm font-semibold text-brand">{index + 1}</span>
                <h3 className="mt-1 font-semibold">{step.title}</h3>
                <p className="mt-2 text-quiet">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-line">
        <p className="mx-auto max-w-6xl px-5 py-6 text-sm text-quiet">
          AeroVision AI. The model can be wrong, so check a panel yourself before you order a repair.
        </p>
      </footer>
    </>
  );
}
