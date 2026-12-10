# domain-package Specification

## Purpose

Gives every repo one versioned, installable source for the domain's terms, contracts and example records, and keeps that source consistent and safe to upgrade.

## Requirements

### Requirement: Manifest describes the package
The package SHALL contain a manifest at its root that states the domain's name, the layout version it follows, and each bounded context with its subdomain type.

#### Scenario: Consumer reads the manifest
- **WHEN** a consumer opens the manifest of an installed package
- **THEN** it finds the domain name, the layout version, and the Gameplay (core) and Players (supporting) contexts

### Requirement: Package carries the domain content
The installed package SHALL contain the glossary map, each context's glossary, the ADRs, the contracts and the Game Record fixtures.

#### Scenario: Another repo installs the package
- **WHEN** a repo installs a published version with read access to the registry
- **THEN** all of that content is present at the paths the layout defines

### Requirement: Layout is validated
Validation SHALL fail when the package does not match the layout version its manifest declares, and SHALL name each file that is wrong and why.

#### Scenario: Declared context has no glossary
- **WHEN** the manifest lists a context that has no glossary
- **THEN** validation fails and names the missing file

#### Scenario: Contract is malformed
- **WHEN** a contract is not a valid document of its declared kind
- **THEN** validation fails and names that contract

#### Scenario: Fixture does not match the Game Record
- **WHEN** a fixture does not satisfy the Game Record contract
- **THEN** validation fails and names that fixture

#### Scenario: Unknown layout version
- **WHEN** the manifest declares a layout version the validator does not support
- **THEN** validation fails and lists the supported versions

### Requirement: Unversioned breaking changes are blocked
A pull request SHALL fail its checks when a contract breaks compatibility with the latest published version and the package version is not raised to signal it. Before 1.0.0 a breaking change raises the minor version; from 1.0.0 it raises the major version.

#### Scenario: Breaking change without a version signal
- **WHEN** a pull request removes a response field and raises only the patch version
- **THEN** its checks fail and name the breaking change

#### Scenario: Breaking change with the right version
- **WHEN** the same pull request raises the version as required
- **THEN** its breaking-change check passes

#### Scenario: Compatible addition
- **WHEN** a pull request adds an optional request field
- **THEN** its breaking-change check passes

#### Scenario: Nothing published yet
- **WHEN** no version has been published
- **THEN** the breaking-change check passes and says there is nothing to compare

### Requirement: Merged versions are published once
Merging to `main` SHALL publish the package when its version is new, only after validation passes, and SHALL never replace a published version.

#### Scenario: New version merged
- **WHEN** a merge to `main` carries an unpublished version and validation passes
- **THEN** that version becomes installable

#### Scenario: Version already published
- **WHEN** a merge to `main` carries an already published version
- **THEN** nothing is published and the run succeeds
