/** Work a run needs before Harbor starts, such as starting its model, and undoing it afterwards. */
export interface RunSetup {
  /** The model Skipper starts for the run. */
  localModel: string;
  /** Resolves once Harbor may start. Progress goes to the run's log. */
  start(log: (text: string) => void): Promise<void>;
  /** Called once when the run ends, is stopped, or fails to set up, including while `start` is still going. */
  end(): void;
}
