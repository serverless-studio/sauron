import * as yup from 'yup';

export const schema = yup.object().shape({
  body: yup.object().shape({
    channelName: yup.string().trim().min(1).required(),
  }).required(),
}).noUnknown(true);
