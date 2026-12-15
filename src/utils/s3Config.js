// Where the air quality datasets are served from. Both values can be overridden in .env
// (e.g. REACT_APP_S3_ENDPOINT_URL=http://localhost:9000 for MinIO); blank values fall back to the defaults.
export const S3_ENDPOINT_URL = process.env.REACT_APP_S3_ENDPOINT_URL || 'https://s3.us-east-2.amazonaws.com';
export const S3_BUCKET_NAME = process.env.REACT_APP_S3_BUCKET_NAME || 'chicago-aq';
export const S3_PREFIX = `${S3_ENDPOINT_URL}/${S3_BUCKET_NAME}/current`;
