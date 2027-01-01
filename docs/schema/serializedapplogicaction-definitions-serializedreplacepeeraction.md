# SerializedReplacePeerAction Schema

```txt
https://timelimit.io/SerializedAppLogicAction#/definitions/SerializedReplacePeerAction
```



| Abstract            | Extensible | Status         | Identifiable | Custom Properties | Additional Properties | Access Restrictions | Defined In                                                                                            |
| :------------------ | :--------- | :------------- | :----------- | :---------------- | :-------------------- | :------------------ | :---------------------------------------------------------------------------------------------------- |
| Can be instantiated | No         | Unknown status | No           | Forbidden         | Forbidden             | none                | [SerializedAppLogicAction.schema.json\*](SerializedAppLogicAction.schema.json "open original schema") |

## SerializedReplacePeerAction Type

`object` ([SerializedReplacePeerAction](serializedapplogicaction-definitions-serializedreplacepeeraction.md))

# SerializedReplacePeerAction Properties

| Property                          | Type     | Required | Nullable       | Defined by                                                                                                                                                                                                                                   |
| :-------------------------------- | :------- | :------- | :------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [type](#type)                     | `string` | Required | cannot be null | [SerializedAppLogicAction](serializedapplogicaction-definitions-serializedreplacepeeraction-properties-type.md "https://timelimit.io/SerializedAppLogicAction#/definitions/SerializedReplacePeerAction/properties/type")                     |
| [oldPackageName](#oldpackagename) | `string` | Required | cannot be null | [SerializedAppLogicAction](serializedapplogicaction-definitions-serializedreplacepeeraction-properties-oldpackagename.md "https://timelimit.io/SerializedAppLogicAction#/definitions/SerializedReplacePeerAction/properties/oldPackageName") |
| [newPackageName](#newpackagename) | `string` | Required | cannot be null | [SerializedAppLogicAction](serializedapplogicaction-definitions-serializedreplacepeeraction-properties-newpackagename.md "https://timelimit.io/SerializedAppLogicAction#/definitions/SerializedReplacePeerAction/properties/newPackageName") |

## type



`type`

* is required

* Type: `string`

* cannot be null

* defined in: [SerializedAppLogicAction](serializedapplogicaction-definitions-serializedreplacepeeraction-properties-type.md "https://timelimit.io/SerializedAppLogicAction#/definitions/SerializedReplacePeerAction/properties/type")

### type Type

`string`

### type Constraints

**enum**: the value of this property must be equal to one of the following values:

| Value            | Explanation |
| :--------------- | :---------- |
| `"REPLACE_PEER"` |             |

## oldPackageName



`oldPackageName`

* is required

* Type: `string`

* cannot be null

* defined in: [SerializedAppLogicAction](serializedapplogicaction-definitions-serializedreplacepeeraction-properties-oldpackagename.md "https://timelimit.io/SerializedAppLogicAction#/definitions/SerializedReplacePeerAction/properties/oldPackageName")

### oldPackageName Type

`string`

## newPackageName



`newPackageName`

* is required

* Type: `string`

* cannot be null

* defined in: [SerializedAppLogicAction](serializedapplogicaction-definitions-serializedreplacepeeraction-properties-newpackagename.md "https://timelimit.io/SerializedAppLogicAction#/definitions/SerializedReplacePeerAction/properties/newPackageName")

### newPackageName Type

`string`
