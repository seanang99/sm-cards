import React from "react";
import { ReactComponent as GithubLogo } from "../../resources/icons/github-mark-white.svg";
import "./style.scss";

/** 
 * Renders Footer component by default
 * @params {copyright} props - notice of the Bible version in use, if it needs one
 * @returns Footer component
 */
const Footer = ({ copyright }) => {
  return (
    <div className="footer">
      <div>
        <p className="description">Scripture Memory App</p>
        <a href="https://github.com/seanang99/sm-cards" aria-label="Source code on GitHub">
          <GithubLogo className="githubLogo" />
        </a>
      </div>
      {copyright ? (
        <p className="footer__copyright">
          {copyright} Text from <a href="https://api.bible">API.Bible</a>, which counts verse views
          anonymously.
        </p>
      ) : null}
    </div>
  );
};

export default Footer;
