---
id: crisis-de-replicacion
titulo: Crisis de replicación
titulo_en: Replication crisis
alias:
  - crisis de reproducibilidad
  - maldición del ganador
modulo: 6
submodulo: '6.4'
orden: 42
nivel: intermedio
prerrequisitos:
  - p-hacking
  - potencia-estadistica
etiquetas:
  - inferencia
  - reproducibilidad
  - potencia
  - sesgo de publicación
resumen: >
  Muchos hallazgos publicados no se repiten al replicar los estudios. La combinación de baja potencia, pocas
  hipótesis verdaderas, publicación selectiva de resultados significativos y p-hacking lo explica.
formula: '\text{VPP} = \frac{\pi(1 - \beta)}{\pi(1 - \beta) + (1 - \pi)\alpha}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: replicacion
    escenario: replicacion
    previa: 0.2
    efecto: 0.4
    n: 25
referencias:
  - clave: kohavi
  - clave: gelman-bda
  - clave: mcelreath
publicado: true
---

## Intuición

En la década de 2010, proyectos de gran escala intentaron repetir estudios publicados en psicología, medicina y economía, y encontraron que una parte importante de los resultados no se reproducía. No hace falta fraude para explicarlo. Basta con que muchos estudios tengan baja potencia, que solo una fracción de las hipótesis probadas sea cierta y que se publiquen sobre todo los resultados significativos.

Con baja potencia, los efectos verdaderos se detectan pocas veces, mientras que el 5 % de las hipótesis falsas sigue produciendo falsos positivos; entre lo publicado, la proporción de falsos crece. Además, los efectos verdaderos que logran cruzar el umbral lo hacen porque el azar los infló: la **maldición del ganador**. Al replicar con el mismo tamaño, el efecto regresa a su valor real, más pequeño, y muchas veces no alcanza significancia.

## Definición

:::definicion[Valor predictivo positivo de un hallazgo]
Si una fracción $\pi$ de las hipótesis probadas es verdadera, la potencia es $1 - \beta$ y el nivel es $\alpha$, la proporción de resultados significativos que corresponden a efectos reales es
$$
\text{VPP} = \frac{\pi(1 - \beta)}{\pi(1 - \beta) + (1 - \pi)\alpha}.
$$
:::

La probabilidad de que una réplica idéntica sea significativa en la misma dirección es aproximadamente $\text{VPP}\,(1 - \beta) + (1 - \text{VPP})\,\alpha/2$.

:::nota[Qué significa cada símbolo]
- $\pi$: proporción previa de hipótesis verdaderas; $1 - \beta$: potencia; $\alpha$: nivel.
- VPP: valor predictivo positivo de un resultado significativo.
:::

## Cómo usar la visualización

Se simulan muchos estudios de dos grupos de 25: el 20 % prueba un efecto real de 0.4 y el resto un efecto nulo. Solo los significativos se "publican" y se replican con el mismo diseño. Cada punto compara el efecto publicado con el de la réplica; los verdes son efectos reales y los rojos falsos positivos.

Experimentos sugeridos:

1. Los efectos publicados se agrupan muy por encima de 0.4 y las réplicas caen cerca de 0.4 o de 0.
2. Subir $n$ a 100: la potencia crece, los publicados se acercan al efecto real y la tasa de replicación mejora mucho.
3. Bajar la proporción de hipótesis verdaderas a 0.05: la mayoría de lo publicado son falsos positivos.

## Ejemplo

Campo con 10 % de hipótesis verdaderas, efecto real $d = 0.5$, 20 por grupo y $\alpha = 0.05$.

1. Potencia: 0.34.
2. VPP $= 0.1 \times 0.34/(0.1 \times 0.34 + 0.9 \times 0.05) = 0.43$: más de la mitad de lo publicado es falso.
3. Probabilidad de replicar: $0.43 \times 0.34 + 0.57 \times 0.025 \approx 0.16$.
4. Los efectos verdaderos publicados promedian bastante más que 0.5, porque solo pasan los inflados por el azar.

:::figura[El campo del ejemplo: 10 % de hipótesis verdaderas, efecto 0.5 y 20 por grupo.]{componente="HypothesisTestViz"}
```yaml
modo: replicacion
escenario: replicacion
previa: 0.1
efecto: 0.5
n: 20
```
:::

## Propiedades

- **Baja potencia reduce el VPP** y exagera los efectos publicados.
- **Pocas hipótesis verdaderas** (campos muy exploratorios) también reducen el VPP.
- **Sesgo de publicación y p-hacking** aumentan los falsos positivos efectivos.
- **Remedios:** estudios con potencia adecuada, prerregistro, publicación de resultados nulos, réplicas sistemáticas y reportar intervalos.

:::figura[Mitad de hipótesis verdaderas y 100 por grupo: alta potencia, efectos publicados cercanos al real y réplicas exitosas.]{componente="HypothesisTestViz"}
```yaml
modo: replicacion
escenario: replicacion
previa: 0.5
efecto: 0.5
n: 100
```
:::

## Errores comunes

- **Interpretar una réplica fallida como refutación del efecto.** Puede ser falta de potencia de la réplica.
- **Confiar en el tamaño del efecto de un estudio pionero.** Suele estar inflado por la maldición del ganador.
- **Atribuir la crisis solo a fraude.** Los mecanismos estadísticos bastan para explicarla.

:::figura[Estudios de 10 por grupo: los efectos publicados exageran enormemente el real y casi nada se replica.]{componente="HypothesisTestViz"}
```yaml
modo: replicacion
escenario: replicacion
previa: 0.1
efecto: 0.5
n: 10
```
:::

## Conexiones

Surge de la combinación de baja [[potencia-estadistica]], [[p-hacking]] y [[el-jardin-de-los-senderos-que-se-bifurcan]], y de las [[malinterpretaciones-del-valor-p]]. Se previene con el [[analisis-de-potencia-y-tamano-de-muestra]] y reportando el [[tamano-del-efecto]].

## Formulario

:::formula[Valor predictivo positivo]
$$
\text{VPP} = \frac{\pi(1 - \beta)}{\pi(1 - \beta) + (1 - \pi)\alpha}
$$

- $\text{VPP}$: proporción de resultados significativos que corresponden a efectos reales; $\pi$: proporción de hipótesis verdaderas; $1 - \beta$: potencia; $\alpha$: nivel.
:::

:::formula[Probabilidad aproximada de replicar]
$$
P(\text{réplica significativa}) \approx \text{VPP}\,(1 - \beta) + (1 - \text{VPP})\,\frac{\alpha}{2}
$$

- $\text{VPP}$: valor predictivo positivo; $1 - \beta$: potencia de la réplica, con el mismo diseño; $\alpha/2$: probabilidad de que un efecto nulo salga significativo en la misma dirección.
:::
