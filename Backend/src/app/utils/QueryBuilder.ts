import type { Query, QueryFilter } from "mongoose";
import { excludeFields, paginationDefaults } from "../constant";

export class QueryBuilder<T> {
  public modelQuery: Query<T[], T>;
  public readonly query: Record<string, string>;
  private conditions: QueryFilter<T> = {};

  constructor(modelQuery: Query<T[], T>, query: Record<string, string>) {
    this.modelQuery = modelQuery;
    this.query = query;
  }

  filter(): this {
    const filter: Record<string, unknown> = { ...this.query };

    for (const field of excludeFields) {
      delete filter[field];
    }

    this.conditions = { ...this.conditions, ...filter } as QueryFilter<T>;
    this.modelQuery = this.modelQuery.find(this.conditions);

    return this;
  }

  where(conditions: QueryFilter<T>): this {
    this.conditions = { ...this.conditions, ...conditions };
    this.modelQuery = this.modelQuery.find(this.conditions);
    return this;
  }

  search(fields: string[]): this {
    const searchTerm = this.query.search?.trim();
    if (!searchTerm) return this;

    const search = {
      $or: fields.map((field) => ({
        [field]: { $regex: searchTerm, $options: "i" },
      })),
    } as QueryFilter<T>;

    this.conditions = { ...this.conditions, ...search };
    this.modelQuery = this.modelQuery.find(this.conditions);

    return this;
  }

  sort(): this {
    const sort = this.query.sort || "-createdAt";
    this.modelQuery = this.modelQuery.sort(sort);
    return this;
  }

  fields(): this {
    const field = this.query.field?.split(",").join(" ");
    if (field) {
      this.modelQuery = this.modelQuery.select(field);
    }
    return this;
  }

  paginate(): this {
    const page = Math.max(1, Number(this.query.page) || paginationDefaults.page);
    const limit = Math.min(
      paginationDefaults.maxLimit,
      Math.max(1, Number(this.query.limit) || paginationDefaults.limit),
    );
    const skip = (page - 1) * limit;

    this.modelQuery = this.modelQuery.skip(skip).limit(limit);
    return this;
  }

  build() {
    return this.modelQuery;
  }

  async getMeta() {
    const total = await this.modelQuery.model.countDocuments(this.conditions);
    const page = Math.max(1, Number(this.query.page) || paginationDefaults.page);
    const limit = Math.min(
      paginationDefaults.maxLimit,
      Math.max(1, Number(this.query.limit) || paginationDefaults.limit),
    );

    return {
      page,
      limit,
      total,
      totalPage: Math.max(1, Math.ceil(total / limit)),
    };
  }
}
