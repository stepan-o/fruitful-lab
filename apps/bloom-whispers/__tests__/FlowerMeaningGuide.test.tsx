import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import FlowerMeaningGuidePage from "@/app/flower-meaning-guide/page";

it("offers the same local guide to download and read without a signup", () => {
  const { container } = render(<FlowerMeaningGuidePage />);
  const url = "/downloads/bloom-whispers-flower-meaning-guide.pdf";
  const download = screen.getByRole("link", { name: "Download the free guide" });
  expect(download).toHaveAttribute("download");
  expect(download).toHaveAttribute("href", url);
  const open = screen.getByRole("link", { name: "Open the PDF in your browser" });
  expect(open).toHaveAttribute("href", url);
  expect(open).not.toHaveAttribute("download");
  expect(container.querySelector("form, input")).toBeNull();
  expect(container.textContent).not.toContain("Delivery will connect");
  expect(readFileSync(join(process.cwd(), "public", url)).subarray(0, 5).toString()).toBe("%PDF-");
});
