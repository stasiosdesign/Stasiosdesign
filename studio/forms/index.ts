import type {ClientForm} from '@stasiosdesign/sanity-cms'
import {contentAndAssets} from './content-and-assets'
import {launchFeedback} from './launch-feedback'
import {websiteBrief} from './website-brief'

/* The forms clients fill in, in the order Collaboration lists them. Each is
   a file here, made and changed in code; the Studio only shares them and
   shows the answers (README, "Clients' forms").

   They are served with the Studio, so anyone can read them: never anything
   confidential in one. Once a form has been shared, its id and its
   questions' ids stay as they are, whatever else changes: the answers are
   kept under them. */
export const FORMS: ClientForm[] = [websiteBrief, contentAndAssets, launchFeedback]
