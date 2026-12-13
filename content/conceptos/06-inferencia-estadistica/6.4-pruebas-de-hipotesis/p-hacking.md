---
id: p-hacking
titulo: P-hacking
titulo_en: P-hacking
alias:
  - pesca de significancia
  - manipulación del valor p
  - dragado de datos
modulo: 6
submodulo: '6.4'
orden: 40
nivel: intermedio
prerrequisitos:
  - malinterpretaciones-del-valor-p
etiquetas:
  - inferencia
  - reproducibilidad
  - falsos positivos
  - prácticas de investigación
resumen: >
  Consiste en probar varias opciones de análisis, variables o tamaños de muestra hasta obtener p < 0.05 y
  reportar solo esa. Aunque cada prueba tenga nivel 5 %, la probabilidad de algún falso positivo se dispara.
formula: 'P(\text{algún } p < \alpha \text{ en } k \text{ pruebas independientes}) = 1 - (1 - \alpha)^k'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: replicacion
    escenario: p-hacking
    resultados: 3
    parada: true
    nMaximo: 100
referencias:
  - clave: kohavi
  - clave: gelman-bda
  - clave: mcelreath
publicado: true
---

## Intuición

Una investigadora mide tres resultados distintos en su experimento (presión, peso, colesterol) y, si ninguno sale significativo con 10 participantes, recluta cinco más y vuelve a probar, hasta 100. Ninguna decisión aislada parece tramposa. Sin embargo, si el tratamiento no tiene ningún efecto, la probabilidad de terminar con algún $p < 0.05$ supera el 50 %. Eso es **p-hacking**: usar la flexibilidad del análisis, consciente o inconscientemente, hasta cruzar el umbral.

El nivel de significancia solo garantiza 5 % de falsos positivos si el análisis se fijó antes de ver los datos. Cada intento adicional es otra oportunidad para que el azar produzca un resultado llamativo, y reportar solo el exitoso oculta todos los intentos fallidos.

## Definición

:::definicion[Inflación del error tipo I]
Si se realizan $k$ pruebas independientes al nivel $\alpha$ con todas las nulas ciertas y se reporta cualquiera que resulte significativa,
$$
P(\text{al menos un falso positivo}) = 1 - (1 - \alpha)^k.
$$
Con **parada opcional** (probar repetidamente mientras se agregan datos y detenerse al cruzar $\alpha$), la probabilidad de rechazar tiende a 1 si se permite seguir indefinidamente.
:::

Formas comunes: medir varias variables de resultado, probar subgrupos, excluir atípicos según convenga, cambiar covariables, transformar datos, detener la recolección al llegar a significancia.

:::nota[Qué significa cada símbolo]
- $k$: número de pruebas o análisis intentados; $\alpha$: nivel de cada prueba.
- $1 - (1 - \alpha)^k$: probabilidad de al menos un rechazo cuando todas las nulas son ciertas.
:::

## Cómo usar la visualización

Estudios sin ningún efecto real, con 3 variables de resultado y datos agregados de 5 en 5 hasta que alguna dé $p < 0.05$ o se llegue a 100. La gráfica muestra cómo evoluciona el menor valor p del último estudio al crecer la muestra; las lecturas acumulan la tasa de falsos positivos.

Experimentos sugeridos:

1. La tasa de falsos positivos ronda el 55 %, más de diez veces el nominal.
2. Desactivar la parada opcional: con 3 variables y $n$ fijo, baja a cerca de 14 %.
3. Una sola variable sin parada opcional: vuelve al 5 %.

## Ejemplo

Efecto nulo; cada prueba al 5 %.

1. Tres variables independientes analizadas una vez: $1 - 0.95^3 = 0.14$.
2. Cinco variables: $1 - 0.95^5 = 0.23$.
3. Una variable con parada opcional, revisando cada 5 datos de 10 a 100: por simulación, cerca de 0.23.
4. Tres variables con parada opcional: cerca de 0.54. Más de la mitad de los estudios sin efecto reportarían un hallazgo.

:::figura[Una sola variable, pero revisando el valor p cada cinco datos: la tasa de falsos positivos se multiplica por más de cuatro.]{componente="HypothesisTestViz"}
```yaml
modo: replicacion
escenario: p-hacking
resultados: 1
parada: true
nMaximo: 100
```
:::

## Propiedades

- **Crece con los grados de libertad del investigador.**
- **Huella en la literatura:** acumulación de valores p justo debajo de 0.05.
- **Remedios:** prerregistro del análisis, corrección por comparaciones múltiples, diseños secuenciales con umbrales ajustados y reporte de todos los análisis.
- **No requiere mala fe:** decisiones razonables tomadas a la vista de los datos bastan.

:::figura[Diez variables analizadas una vez con 50 datos: sin parada opcional, la probabilidad teórica de algún hallazgo falso es de 40 %, y la simulación da 36 %.]{componente="HypothesisTestViz"}
```yaml
modo: replicacion
escenario: p-hacking
resultados: 10
parada: false
nMaximo: 50
```
:::

## Errores comunes

- **Creer que agregar datos hasta llegar a significancia es inofensivo.** Infla el error tipo I aunque cada prueba sea válida.
- **Reportar solo las variables significativas.** Oculta el número real de pruebas.
- **Pensar que un valor p de 0.049 es igual de convincente venga de donde venga.** Su significado depende de cuántos análisis se intentaron.

:::figura[Parada opcional con máximo de 200 datos: cuantas más revisiones se permiten, mayor la tasa de falsos positivos.]{componente="HypothesisTestViz"}
```yaml
modo: replicacion
escenario: p-hacking
resultados: 1
parada: true
nMaximo: 200
```
:::

## Conexiones

Explota las [[malinterpretaciones-del-valor-p]] y el [[nivel-de-significancia]]. Su versión sin intención deliberada es [[el-jardin-de-los-senderos-que-se-bifurcan]], y ambos contribuyen a la [[crisis-de-replicacion]].

## Formulario

:::formula[Probabilidad de al menos un falso positivo]
$$
1 - (1 - \alpha)^k
$$

- $k$: número de pruebas independientes con la nula cierta; $\alpha$: nivel de cada una.
:::

:::formula[Corrección de Bonferroni]
$$
\alpha_{\text{por prueba}} = \frac{\alpha}{k}
$$

- $\alpha_{\text{por prueba}}$: nivel de cada prueba; $\alpha$: probabilidad máxima deseada de algún falso positivo; $k$: número de pruebas.
:::
