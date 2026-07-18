import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders the app heading", () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: /text summarizer/i })).toBeInTheDocument();
});

test("shows the text input area", () => {
  render(<App />);
  expect(screen.getByPlaceholderText(/paste your article/i)).toBeInTheDocument();
});
