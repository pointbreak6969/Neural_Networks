import type { Metadata } from "next";
import { NeuralLabApp } from "@/components/NeuralLabApp";

export const metadata: Metadata = { title: "Full lab | Neural Lab" };

export default function LabPage() {
  return <NeuralLabApp />;
}
