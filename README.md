# Our Air: A Chicago Mapping Application
### Building on the Open Air Chicago Sensor Network

![Our Air Homepage](public/img/homepage.png)

## About
**Our Air** is a Chicago mapping application that bridges air quality data, scientific exploration, community empowerment and advocacy, making city-wide air quality metrics legible for all Chicago residents.

We present and build on the largest [sensor-based air monitoring network](https://www.chicago.gov/city/en/depts/cdph/supp_info/Environment/open-air-chicago.html) in the U.S. (and the second largest in the world). Through community and cross-sector collaborations, we make sure the data is easily accessible, transparent, in context, and ready for action in policy-making, community empowerment and advocacy.

We will continue to refine the dashboard and add resources over time. We welcome scientific, regulatory and community input. Please [open an issue](https://github.com/healthyregions/chi-air/issues/new/choose) or use the Contact page on the site.

The site is available in English, Spanish, Simplified Chinese and Polish (see [Translations](./docs/TRANSLATIONS.md)).

Read more about the projects and people involved on the site's **About** and **Team** pages.

## Data
Sensor measurements come from two networks, which you can switch between on the map:

- **Open Air**: the [Clarity](https://www.clarity.io/) sensors of the Open Air Chicago network
- **AirNow**: US EPA regulatory monitors in Chicago, from the [AirNow API](https://docs.airnowapi.org/), for comparison

The companion [clarity-aq-pipeline](https://github.com/healthyregions/clarity-aq-pipeline) repository fetches both, quality-checks them, averages them (hourly through yearly) and publishes them as public Parquet datasets. The map shows AQI, PM2.5 and NO2 where a network publishes them.

The site's **Download** page exports sensor data as CSV or GeoJSON, filtered by metric, sensor, time granularity and date range.

Environmental and community context layers are managed through the Google Sheets-based CMS described in the [development docs](./docs/README.md#content-management-system).

## Citation
The formal citation for the **Our Air** project will be managed through *Zenodo* when the first official release is published. Check back here for the DOI.

## Technical Development

**Our Air** is an open source project, with its website development led by the [Healthy Regions & Policies Lab (HEROP)](https://healthyregions.org/) at the Department of Geography & GIScience at the University of Illinois Urbana-Champaign.

Sara Lambert (UIUC, NCSA) was the lead software engineer, with infrastructure development by Adam Cox (formerly UIUC) and support from multiple team members at HEROP, overseen by M. Kolak (UIUC). Design was led by Shubham Kumar (UIUC). We are grateful to UIC and the many community teams and residents who co-designed and co-developed at every stage of implementation, helping make this vision a reality. We thank the Project PI, Prof. Serap Erdal (UIC), for their constant support and for integrating our team into the wider Chicago "sensing" space, as well as Drs. Persky and Wang and all of the UIC team collaborators.

Our Air is a fork of [ChiVes](https://chichives.com) ([source](https://github.com/healthyregions/chicago-environment-explorer)), another open source project managed by the HEROP team.

See the [development docs](./docs/README.md) to build and run this application locally.

## Contributing
Bug reports, design suggestions and other ideas are welcome through [GitHub issues](https://github.com/healthyregions/chi-air/issues/new/choose). Please follow our [Code of Conduct](./CODE_OF_CONDUCT.md).

## License
This project is licensed under the GPL-3.0 license (see `package.json`).
