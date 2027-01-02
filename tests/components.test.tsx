// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Trash2 } from "lucide-react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Transport } from "@/components/controls/transport";
import { CodePanel } from "@/components/education/code-panel";
import { ExercisePlayer } from "@/components/exercises/exercise-player";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { newExercise } from "@/exercises/defaults";

beforeAll(() => {
  // jsdom has no dialogs. Opening and closing is all that is needed here.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);

describe("playback controls", () => {
  const props = {
    total: 5,
    isPlaying: false,
    speed: 1 as const,
    onSeek: vi.fn(),
    onToggle: vi.fn(),
    onRestart: vi.fn(),
    onSpeed: vi.fn(),
  };
  it("cannot leave the execution", () => {
    const { rerender } = render(<Transport {...props} index={0} />);
    expect(screen.getByRole("button", { name: "Previous step" }).hasAttribute("disabled")).toBe(
      true,
    );
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    expect(props.onSeek).toHaveBeenLastCalledWith(1);
    rerender(<Transport {...props} index={4} />);
    expect(screen.getByRole("button", { name: "Next step" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByText("Step 5 of 5")).toBeDefined();
  });
  it("are off while there is nothing to play", () => {
    render(<Transport {...props} index={0} total={0} />);
    for (const button of screen.getAllByRole("button"))
      expect(button.hasAttribute("disabled")).toBe(true);
  });
});

describe("a button that asks first", () => {
  it("acts only after the confirmation", () => {
    const act = vi.fn();
    render(
      <ConfirmButton
        icon={Trash2}
        label="Delete"
        question="Really?"
        confirmLabel="Delete it"
        onConfirm={act}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete it" }));
    expect(act).toHaveBeenCalledOnce();
  });
});

describe("reference code", () => {
  it("switches between the languages", () => {
    const code = {
      java: "class A {}",
      python: "def a(): pass",
      cpp: "int a;",
      typescript: "let a;",
    };
    render(<CodePanel name="a" code={code} />);
    expect(screen.getByLabelText("Java code").textContent).toContain("class A {}");
    fireEvent.click(screen.getByRole("radio", { name: "Python" }));
    expect(screen.getByLabelText("Python code").textContent).toContain("def a(): pass");
  });
});

describe("exercises", () => {
  it("explain wrong answers, give hints and accept a right one", async () => {
    const exercise = {
      ...newExercise(),
      title: "Order",
      hints: ["Use a queue."],
    };
    render(<ExercisePlayer exercise={exercise} />);
    const field = await screen.findByLabelText("Your answer");
    fireEvent.change(field, { target: { value: "H, A" } });
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    await waitFor(() => expect(document.querySelector('[data-feedback="wrong"]')).not.toBeNull());
    fireEvent.click(screen.getByRole("button", { name: /^Hint/ }));
    expect(screen.getByText("Use a queue.")).toBeDefined();
    fireEvent.change(screen.getByLabelText("Your answer"), {
      target: { value: "A, B, C, D, E, F, G, H" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    await waitFor(() => expect(document.querySelector('[data-feedback="correct"]')).not.toBeNull());
  });
});
