---
id: prueba-a-a
titulo: Prueba A/A
titulo_en: A/A test
alias:
  - experimento A/A
  - prueba de validación
modulo: 5
submodulo: '5.3'
orden: 8
nivel: intermedio
prerrequisitos:
  - prueba-a-b
relaciones:
  - tipo: relacionado
    id: unidades-experimentales-y-unidades-de-observacion
etiquetas:
  - validación
  - falsos positivos
  - distribución del valor p
  - plataforma de experimentación
resumen: >
  Experimento en el que ambos grupos reciben exactamente la misma versión. Sirve para comprobar que la
  plataforma asigna y analiza bien: los valores p deben distribuirse de manera uniforme y solo 5 % debe
  salir significativo.
formula: 'p \sim \text{Uniforme}(0, 1) \text{ bajo } H_0 \;\Rightarrow\; P(p < \alpha) = \alpha'
visualizacion:
  componente: ABTestSimulator
  parametros:
    modo: aa
    experimentos: 500
    usuariosPorVariante: 2000
    tasa: 0.1
referencias:
  - clave: kohavi
publicado: true
---

## Intuición

Antes de confiar en una báscula se pesa algo de peso conocido. Antes de confiar en una plataforma de pruebas A/B se corre una **prueba A/A**: se divide el tráfico en dos grupos, pero ambos ven exactamente la misma página. Como no hay ninguna diferencia real, la prueba debería decir "no hay diferencia" casi siempre. Casi, porque con un nivel de 5 % se espera que una de cada veinte pruebas A/A salga significativa por azar.

Una sola prueba A/A dice poco; cientos de ellas dicen mucho. Si la plataforma funciona, los valores p de muchas pruebas A/A se reparten de manera pareja entre 0 y 1: tantos entre 0 y 0.05 como entre 0.95 y 1. Si se amontonan cerca de cero, algo está mal: la asignación no es aleatoria, hay usuarios contados dos veces, o la fórmula del error estándar supone independencia donde no la hay. La prueba A/A detecta esos fallos antes de que contaminen decisiones reales.

## Definición

:::definicion[Prueba A/A]
Una **prueba A/A** asigna aleatoriamente las unidades a dos grupos que reciben el mismo tratamiento y analiza la métrica con el mismo procedimiento que una prueba A/B. Bajo un procedimiento correcto, la hipótesis nula es verdadera por construcción y el valor p cumple
$$
P(p \le u) = u \quad \text{para todo } u \in [0, 1],
$$
es decir, $p$ tiene distribución uniforme; en particular, la proporción de pruebas con $p < \alpha$ es $\alpha$.
:::

En $m$ pruebas A/A independientes, el número de resultados significativos sigue una distribución binomial con parámetros $m$ y $\alpha$, así que su proporción debe estar en $\alpha \pm 2\sqrt{\alpha(1-\alpha)/m}$ con alta probabilidad. Una proporción mayor indica que el error estándar está subestimado o que la asignación tiene un sesgo; una forma no uniforme del histograma de valores p indica el tipo de problema.

:::nota[Qué significa cada símbolo]
- $p$: valor p de una prueba A/A.
- $u$: cualquier número entre 0 y 1.
- $\alpha$: nivel de significancia, por ejemplo 0.05.
- $m$: número de pruebas A/A independientes.
- $H_0$: hipótesis de que no hay diferencia, verdadera en una prueba A/A.
:::

## Cómo usar la visualización

Cada barra del histograma cuenta los valores p de muchas pruebas A/A en un intervalo de ancho 0.05; la franja roja marca la región $p < 0.05$. Al reproducir se acumulan 500 pruebas. El selector cambia la unidad de análisis: usuarios, que es la unidad que se aleatoriza, o visitas, que cuentan varias veces a cada usuario.

Experimentos sugeridos:

- Con el análisis por usuarios, observa que las barras tienen alturas parecidas y que cerca de 5 % de las pruebas cae en la franja roja.
- Cambia a análisis por visitas: los valores p se amontonan cerca de cero y los falsos positivos se multiplican.
- Sube las visitas adicionales por usuario y observa que el problema empeora.

## Ejemplo

Una empresa corre 500 pruebas A/A con 2000 usuarios por grupo.

1. Se esperan $500 \cdot 0.05 = 25$ pruebas significativas.
2. Rango razonable: $0.05 \pm 2\sqrt{0.05 \cdot 0.95/500} = 0.05 \pm 0.019$, es decir, entre 16 y 34 pruebas.
3. Si salen 70 pruebas significativas (14 %), la plataforma tiene un problema.
4. Al revisar, se descubre que la métrica se calcula por visita y no por usuario: los usuarios con muchas visitas pesan más y sus visitas no son independientes.

:::figura[Error de unidad de análisis: los usuarios se asignan al azar, pero la conversión se calcula por visita, con dos visitas adicionales por usuario en promedio. Los valores p se amontonan cerca de cero.]{componente="ABTestSimulator"}
```yaml
modo: aa
experimentos: 500
usuariosPorVariante: 2000
tasa: 0.1
duplicados: 2
```
:::

## Propiedades

- **Bajo un procedimiento correcto, el valor p es uniforme**, y la tasa de falsos positivos es exactamente $\alpha$.
- **Detecta errores de varianza:** si el error estándar se subestima, el histograma sube cerca de cero.
- **Detecta errores de asignación:** desequilibrios en el reparto de usuarios aparecen como diferencias sistemáticas.
- **Sirve para estimar la variabilidad real** de una métrica antes de planear experimentos.

:::figura[Propiedad de la uniformidad con un tamaño distinto: con 500 usuarios por grupo y una conversión de 30 %, el histograma sigue siendo plano.]{componente="ABTestSimulator"}
```yaml
modo: aa
experimentos: 500
usuariosPorVariante: 500
tasa: 0.3
```
:::

## Errores comunes

- **Esperar que todas las pruebas A/A den "no significativo".** Un 5 % de resultados significativos es lo correcto.
- **Juzgar la plataforma con una sola prueba A/A.** Un resultado significativo aislado no indica nada; hace falta la distribución de muchos.
- **Analizar por una unidad distinta de la que se aleatoriza**, como visitas o páginas vistas cuando se asignan usuarios.

:::figura[Error de juzgar con pocas pruebas: con solo 20 pruebas A/A el histograma de valores p es irregular aunque la plataforma funcione bien; la forma uniforme solo aparece con cientos de pruebas.]{componente="ABTestSimulator"}
```yaml
modo: aa
experimentos: 20
usuariosPorVariante: 2000
tasa: 0.1
```
:::

## Conexiones

La prueba A/A es una [[prueba-a-b]] sin tratamiento, usada como control de calidad. El error más común que revela es tratar como independientes observaciones de la misma unidad, la confusión entre [[unidades-experimentales-y-unidades-de-observacion]]. La uniformidad del valor p bajo la hipótesis nula se relaciona con la [[transformada-integral-de-probabilidad]], y el conteo de falsos positivos sigue una [[distribucion-binomial]].

## Formulario

:::formula[Uniformidad del valor p bajo la hipótesis nula]
$$
P(p \le u) = u, \qquad 0 \le u \le 1
$$

- $P(\cdot)$: probabilidad; $p$: valor p de una prueba A/A.
- $u$: cualquier número entre 0 y 1; vale cuando el procedimiento es correcto y no hay efecto real.
:::

:::formula[Falsos positivos esperados]
$$
\mathbb{E}[\#\{p < \alpha\}] = m\,\alpha
$$

- $\mathbb{E}[\cdot]$: esperanza; $\#\{p < \alpha\}$: número de pruebas con valor p menor que $\alpha$.
- $m$: número de pruebas A/A; $\alpha$: nivel de significancia.
:::

:::formula[Rango razonable de la proporción de falsos positivos]
$$
\alpha \pm 2\sqrt{\frac{\alpha(1-\alpha)}{m}}
$$

- $\alpha$: nivel de significancia, la proporción esperada de falsos positivos.
- $m$: número de pruebas A/A; el $\pm 2$ error estándar viene de la aproximación normal a la distribución binomial del conteo.
:::
