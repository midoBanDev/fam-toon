type Detection = [number, number, number, number]
type Classifier = (row: number, col: number, size: number, pixels: Uint8Array, stride: number) => number
declare const pico: {
  unpack_cascade(bytes: Int8Array): Classifier
  run_cascade(image: {pixels: Uint8Array; nrows: number; ncols: number; ldim: number}, classify: Classifier,
    params: {minsize: number; maxsize: number; scalefactor: number; shiftfactor: number}): Detection[]
  cluster_detections(detections: Detection[], overlap: number): Detection[]
}
export = pico
