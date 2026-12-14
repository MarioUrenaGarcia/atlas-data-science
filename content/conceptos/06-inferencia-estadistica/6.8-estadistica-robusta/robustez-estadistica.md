---
id: robustez-estadistica
titulo: Robustez estadística
titulo_en: Statistical robustness
alias:
  - estadística robusta
  - métodos robustos
modulo: 6
submodulo: '6.8'
orden: 1
nivel: intermedio
prerrequisitos:
  - m-estimadores
  - media-recortada
etiquetas:
  - inferencia
  - robustez
  - valores atípicos
  - contaminación
resumen: >
  Estudia procedimientos que siguen dando buenos resultados cuando una parte de los datos no sigue el
  modelo: errores de captura, valores atípicos o colas más pesadas de lo supuesto.
formula: 'F_\varepsilon = (1 - \varepsilon) F + \varepsilon G'
visualizacion:
  componente: RobustnessLab
  parametros:
    modo: contaminacion
    n: 40
    desplazamiento: 8
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

Una paquetería pesa 40 paquetes; casi todos rondan los 10 kg, pero al capturar algunos registros alguien agregó un dígito y quedaron 8 kg más pesados. La media trata a cada registro con el mismo peso, así que un solo error ya la mueve, y con varios errores deja de describir a los paquetes reales. La mediana apenas se entera.

La estadística robusta parte de reconocer que los modelos son aproximaciones: los datos reales casi siempre contienen una fracción pequeña de observaciones que vienen de otra parte. Un procedimiento robusto rinde casi igual que el óptimo cuando el modelo se cumple y no se derrumba cuando una fracción moderada de los datos lo viola. Para medirlo se usan dos herramientas: el punto de quiebre, que dice cuánta contaminación aguanta un estimador antes de volverse inútil, y la función de influencia, que dice cuánto lo mueve una sola observación.

## Definición

:::definicion[Modelo de contaminación]
Se supone que los datos siguen
$$
F_\varepsilon = (1 - \varepsilon) F + \varepsilon G,
$$
donde $F$ es el modelo ideal (por ejemplo, normal), $G$ una distribución arbitraria de errores y $\varepsilon \in [0, 1)$ la fracción contaminada. Un estimador $T$ es **robusto** si su sesgo $\sup_G |T(F_\varepsilon) - T(F)|$ se mantiene acotado y pequeño para $\varepsilon$ pequeño, y si su eficiencia bajo $F$ es alta.
:::

:::nota[Qué significa cada símbolo]
- $F$: distribución del modelo; $G$: distribución de la contaminación; $\varepsilon$: fracción de datos contaminados.
- $F_\varepsilon$: mezcla que generan los datos; $T(F)$: valor del estimador aplicado a una distribución.
- $\sup_G$: el peor caso sobre todas las contaminaciones posibles.
:::

## Cómo usar la visualización

Arriba están los pesos registrados; los ámbar tienen un error de captura. En cada paso crece la fracción contaminada, de 0 a 50 %. Abajo se trazan cinco estimadores de posición: media, media recortada al 10 %, mediana, Huber y bicuadrada de Tukey. La línea punteada es el peso medio real. Con la casilla de escala se comparan la desviación estándar, el rango intercuartílico y la MAD.

Experimentos sugeridos:

1. Observar los primeros pasos: la media se separa de inmediato y las demás curvas siguen planas.
2. Ver cuándo se dispara la media recortada: poco después del 10 %, la fracción que recorta.
3. Reducir el error de captura a 2 kg: los errores se confunden con los datos buenos y todos los estimadores se mueven un poco.

## Ejemplo

Diez paquetes pesan 9.6, 9.8, 9.9, 10.0, 10.0, 10.1, 10.2, 10.3, 10.4 y 18.1 kg; el último tiene un error de captura de 8 kg.

1. Media: $108.4/10 = 10.84$ kg, casi un kilo por encima de lo que pesa un paquete típico.
2. Mediana: el promedio del quinto y sexto valor, $(10.0 + 10.1)/2 = 10.05$ kg.
3. Media recortada al 10 % (quita uno por lado): $(108.4 - 9.6 - 18.1)/8 = 10.09$ kg.
4. Sin el error, la media de los nueve paquetes buenos sería $90.3/9 = 10.03$ kg: la mediana y la media recortada quedan cerca, la media no.

:::figura[Escala con los mismos datos: la desviación estándar se dispara desde el primer error, mientras la MAD normalizada sigue cerca de 1 kg hasta acercarse a la mitad de datos contaminados.]{componente="RobustnessLab"}
```yaml
modo: contaminacion
n: 40
desplazamiento: 8
escala: true
```
:::

## Propiedades

- **Compromiso robustez y eficiencia:** la media es óptima con datos normales y frágil; la mediana es muy robusta y pierde eficiencia (64 % con datos normales). Huber y Tukey logran 95 % de eficiencia con mucha más robustez que la media.
- **Punto de quiebre:** de 0 para la media, 50 % para la mediana y la MAD.
- **Influencia acotada:** los estimadores robustos limitan cuánto puede mover el resultado un solo dato.
- **No sustituye la revisión de datos:** sirve para estimar bien a pesar de los errores y para detectarlos, porque los datos con poco peso son candidatos a revisar.

:::figura[Error de captura pequeño, de 2 kg: los datos contaminados se mezclan con los buenos y todos los estimadores se desplazan algo, aunque la media sigue siendo la que más se mueve.]{componente="RobustnessLab"}
```yaml
modo: contaminacion
n: 40
desplazamiento: 2
```
:::

## Errores comunes

- **Eliminar atípicos a mano y luego usar la media** como si no se hubiera hecho nada: el error estándar resultante es demasiado optimista.
- **Confundir robusto con no paramétrico.** Una prueba de rangos es libre de distribución; un estimador M es paramétrico en su modelo y robusto ante desviaciones de él.
- **Creer que un estimador robusto ignora los datos extremos.** Les da menos peso, pero no siempre cero.

:::figura[Cien paquetes: con más datos la contaminación sigue rompiendo la media al mismo ritmo, porque lo que importa es la fracción, no el número de errores.]{componente="RobustnessLab"}
```yaml
modo: contaminacion
n: 100
desplazamiento: 8
```
:::

## Conexiones

Se formaliza con el [[punto-de-quiebre]] y la [[funcion-de-influencia]]. Sus herramientas principales son la [[mediana-y-mad-como-estimadores-robustos]], el [[estimador-m-de-huber]] y la [[funcion-bicuadrada-de-tukey]]; en regresión, la [[regresion-robusta]] y [[ransac]]. Generaliza la idea de la [[media-recortada]] y se apoya en los [[m-estimadores]].

## Formulario

:::formula[Modelo de contaminación]
$$
F_\varepsilon = (1 - \varepsilon) F + \varepsilon G
$$

- $F$: modelo ideal; $G$: distribución de la contaminación; $\varepsilon$: fracción contaminada.
:::

:::formula[Sesgo máximo]
$$
b(\varepsilon) = \sup_G \big|T(F_\varepsilon) - T(F)\big|
$$

- $b(\varepsilon)$: peor sesgo con contaminación $\varepsilon$; $T$: funcional del estimador; $\sup_G$: máximo sobre todas las $G$.
:::

:::formula[Media recortada]
$$
\bar{x}_\alpha = \frac{1}{n - 2\lfloor \alpha n \rfloor}\sum_{i = \lfloor \alpha n \rfloor + 1}^{n - \lfloor \alpha n \rfloor} x_{(i)}
$$

- $\alpha$: fracción recortada en cada extremo; $x_{(i)}$: datos ordenados; $\lfloor \cdot \rfloor$: parte entera.
:::
