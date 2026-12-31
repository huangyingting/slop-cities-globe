This project contains code from the projects below, all under the MIT License.

---- https://github.com/mrdoob/slop-newyork ----

MIT License

Copyright (c) 2026 Mr.doob

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---- https://github.com/biko8/slop-barcelona ----

MIT License

Copyright (c) 2026 Mr.doob

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---- https://github.com/zz85/slop-singapore ----

MIT License

Copyright (c) 2026 Mr.doob

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---- https://github.com/treycausey/slop-seattle ----

MIT License

Copyright (c) 2026 Mr.doob

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---- Basis Universal ----

public/basis/ is the transcoder of https://github.com/BinomialLLC/basis_universal, (c) Binomial LLC, as distributed with
three.js, licensed under the Apache License 2.0: https://www.apache.org/licenses/LICENSE-2.0

---- Data ----

Buildings, streets, parks, signals and trees of all cities but New York (cities/*/js/*geodata.js) are derived from
OpenStreetMap, (c) OpenStreetMap contributors, and available under the Open Database License (ODbL) 1.0:
https://www.openstreetmap.org/copyright

New York's (cities/new-york/js/nyc-geodata.js, public/data/new-york), as packed by mrdoob/slop-newyork: Borough Boundaries, Street
Centerline, Parks Properties, Building Footprints and Forestry Tree Points from NYC Open Data; Central Park, piers, landmarks and
the New Jersey shore (c) OpenStreetMap contributors (ODbL). Barcelona's is packed by biko8/slop-barcelona.

Singapore's tree inventory: Trees.sg (c) National Parks Board, as collected by https://github.com/cheeaun/sgtreesdata

The hills of San Francisco and Seattle (cities/*/js/geodata.js) are derived from elevation data of the US Geological
Survey's 3D Elevation Program (public domain), via Mapzen's terrain tiles: https://registry.opendata.aws/terrain-tiles/

Those of Hong Kong are derived from the 5 m Digital Terrain Model of the Lands Department, the Government of the Hong Kong
Special Administrative Region, provided under the terms of https://data.gov.hk/en/terms-and-conditions

Tokyo's buildings (cities/tokyo/js/geodata.js) are derived from the 3D city models of Project PLATEAU, Ministry of Land,
Infrastructure, Transport and Tourism of Japan, licensed CC BY 4.0: https://www.mlit.go.jp/plateau/site-policy/
Changes: outlines simplified, heights rounded to a decimetre. Its hills are derived from the DEM5A elevation tiles of the
Geospatial Information Authority of Japan: https://maps.gsi.go.jp/development/ichiran.html

Sydney's hills are derived from the Digital Elevation Model (DEM) of Australia derived from LiDAR 5 Metre Grid,
(c) Commonwealth of Australia (Geoscience Australia), licensed CC BY 4.0: https://creativecommons.org/licenses/by/4.0/

Those of Istanbul and Rio de Janeiro are derived from Mapzen's terrain tiles, https://registry.opendata.aws/terrain-tiles/:
NASA's Shuttle Radar Topography Mission (public domain) and EU-DEM, produced using Copernicus data and information funded
by the European Union. Changes: smoothed; some summits of Rio raised to their surveyed heights.

Heights of buildings in Shanghai, Chicago, Istanbul and Rio de Janeiro that OpenStreetMap has none for are estimated from
World Settlement Footprint 3D, (c) German Aerospace Center (DLR), licensed CC BY 4.0:
https://creativecommons.org/licenses/by/4.0/ and https://download.geoservice.dlr.de/WSF3D/files/

Shanghai's buildings that OpenStreetMap lacks, and heights of those it has no height for, are derived from 3D-GloBFP, Che, Y.
et al. (2024), Building height of Asia in 3D-GloBFP, https://doi.org/10.5281/zenodo.12674244, licensed CC BY 4.0. Changes:
outlines simplified, heights rounded to storeys.

Heights of buildings in Chicago, Seattle and San Francisco are taken from Overture Maps (https://overturemaps.org/), under the ODbL 1.0: lidar
of the US Geological Survey (public domain) and Microsoft's Global ML Building Footprints (ODbL).

Heights of buildings that OpenStreetMap has none for:
- Hong Kong: Building, Lands Department, the Government of the Hong Kong Special Administrative Region, provided under the terms of
  https://portal.csdi.gov.hk/csdi-webpage/doc/TNC
- Paris: BD TOPO (c) IGN, Licence Ouverte / Open Licence 2.0: https://geoservices.ign.fr/bdtopo
- London: LIDAR Composite DSM and DTM 2022, (c) Environment Agency copyright and/or database right 2022. All rights reserved.
  Contains public sector information licensed under the Open Government Licence v3.0:
  https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Amsterdam: 3DBAG by tudelft3d and 3DGI, licensed CC BY 4.0: https://3dbag.nl/
- Rio de Janeiro: Edificações (2013), Prefeitura da Cidade do Rio de Janeiro, licensed CC BY 4.0: https://www.data.rio/
- Sydney: guessed from OpenStreetMap's own and World Settlement Footprint 3D, (c) DLR, CC BY 4.0
Changes: matched to OpenStreetMap's outlines and rounded; towers missing on the podiums of Hong Kong, Paris
and Rio de Janeiro, and buildings missing in Rio de Janeiro, added.

---- https://github.com/LightYearZh/slop-wuhan ----

MIT License

Copyright (c) 2026 Mr.doob
Copyright (c) 2026 LightYearZh (Wuhan adaptations)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---- https://github.com/emmanpi/slop-geneva ----

MIT License

Copyright (c) 2026 Mr.doob

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
