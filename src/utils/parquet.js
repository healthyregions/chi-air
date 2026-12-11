import {asyncBufferFromUrl, parquetReadObjects} from "hyparquet";
import {compressors} from "hyparquet-compressors";

// Given a url, columns, & start/end index, fetch from a Parquet dataset
const maxRetries = 5;
export const fetchPq = async ({ url, columns, rowStart, rowEnd }) => {
  let retries = 0;
  // Fetch the list of location id, name, coordinates
  while (retries < maxRetries) {
    try {
      return await parquetReadObjects({
        file: await asyncBufferFromUrl({url}),
        columns,
        rowStart,
        rowEnd,
        compressors
      });
    } catch (e) {
      console.warn(`Warning: Failed fetching (${retries}/${maxRetries}) from ${url}. Retrying...`, e);
      retries = retries+1;
    }
  }

  console.error(`ERROR: Failed to fetch Parquet dataset from ${url} after ${maxRetries} retries.`);
};
