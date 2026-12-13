export interface FindByIdServiceInterface<TDocument = unknown> {
  findById(id: string): Promise<TDocument | null>;
}
