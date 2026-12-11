import {useSelector} from "react-redux";

// Adapter to provide a selector/reducer as a drop-in replacement for useState
export const useSelectorAsState = (selector, reducer, dispatch) => {
  return [ useSelector(selector), (s) => dispatch(reducer(s)) ];
}
