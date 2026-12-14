---
id: funcion-bicuadrada-de-tukey
titulo: Función bicuadrada de Tukey
titulo_en: Tukey's biweight function
alias:
  - bipeso de Tukey
  - biweight
  - estimador redescendiente
modulo: 6
submodulo: '6.8'
orden: 5
nivel: intermedio
prerrequisitos:
  - estimador-m-de-huber
etiquetas:
  - robustez
  - estimadores M
  - redescendiente
resumen: >
  Función de pérdida acotada cuya derivada vuelve a cero para residuos mayores que k: los datos muy
  alejados no influyen en nada. Con k = 4.685 tiene 95 % de eficiencia con datos normales.
formula: '\psi_k(u) = u\Big(1 - \frac{u^2}{k^2}\Big)^2\,\mathbf{1}\{|u| \le k\}'
visualizacion:
  componente: RobustnessLab
  parametros:
    modo: perdidas
    funcion: tukey
    k: 4.685
    atipicos: 3
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

Con la pérdida de Huber, un paquete mal etiquetado sigue tirando del estimador con una fuerza constante, por lejos que esté. La bicuadrada de Tukey razona distinto: un dato a dos o tres desviaciones del centro es raro pero plausible y merece algo de peso; un dato a diez desviaciones casi seguro es un error y no debería contar nada.

Su función $\psi$ crece cerca del centro, alcanza un máximo y luego regresa a cero en $\pm k$; por eso se llama redescendiente. Los pesos van suavemente de 1 en el centro a 0 en $\pm k$. El precio es que la pérdida ya no es convexa: puede tener varios mínimos, y el resultado depende del punto de partida. Por eso se arranca de un estimador muy robusto, como la mediana o, en regresión, un ajuste de alto punto de quiebre.

## Definición

:::definicion[Función bicuadrada]
Para un residuo estandarizado $u$ y una constante $k > 0$,
$$
\rho_k(u) = \begin{cases} \frac{k^2}{6}\Big[1 - \big(1 - (u/k)^2\big)^3\Big] & |u| \le k \\ \frac{k^2}{6} & |u| > k \end{cases},\qquad
\psi_k(u) = u\big(1 - (u/k)^2\big)^2\,\mathbf{1}\{|u| \le k\},
$$
y el peso de mínimos cuadrados reponderados es $w(u) = \big(1 - (u/k)^2\big)^2\,\mathbf{1}\{|u| \le k\}$. El estimador de posición minimiza $\sum_i \rho_k\big((x_i - \mu)/\hat{s}\big)$ con una escala robusta fija $\hat{s}$.
:::

:::nota[Qué significa cada símbolo]
- $u$: residuo estandarizado; $k$: constante de ajuste; $\rho_k$: pérdida; $\psi_k$: su derivada.
- $w(u)$: peso del dato; $\mathbf{1}\{|u| \le k\}$: indicadora de que el residuo está dentro de $\pm k$.
- $x_i$: observaciones; $\mu$: posición; $\hat{s}$: escala robusta.
:::

## Cómo usar la visualización

Las gráficas muestran la pérdida bicuadrada, su derivada y el peso, con los paquetes de la iteración actual como puntos. Abajo, el tamaño de cada paquete es su peso. Los paquetes mal etiquetados pierden peso conforme avanzan las iteraciones; los que quedan más allá de $\pm k$ caen en la zona plana de $\psi$ y su peso es 0.

Experimentos sugeridos:

1. Con 3 paquetes mal etiquetados, seguir las iteraciones: su peso baja y la estimación se aleja de la media hacia los paquetes buenos.
2. Bajar $k$ a 2: algunos paquetes buenos también pierden peso y la estimación se vuelve más ruidosa.
3. Cambiar a Huber con la misma configuración y comparar el peso final de los paquetes mal etiquetados.

## Ejemplo

Pesos con $k = 4.685$ para residuos estandarizados:

1. $u = 1$: $w = (1 - 1/21.95)^2 = (0.954)^2 = 0.910$.
2. $u = 3$: $w = (1 - 9/21.95)^2 = (0.590)^2 = 0.348$.
3. $u = 4.685$ o más: $w = 0$.
4. Con Huber ($k = 1.345$) los pesos serían 1, $1.345/3 = 0.448$ y, para $u = 10$, $0.135$: menores en el centro, pero nunca nulos en los extremos.

:::figura[Bicuadrada con k = 2: la zona de peso positivo se angosta y algunos paquetes correctos pierden peso.]{componente="RobustnessLab"}
```yaml
modo: perdidas
funcion: tukey
k: 2
atipicos: 3
```
:::

## Propiedades

- **Redescendiente:** $\psi_k(u) = 0$ para $|u| > k$; los errores groseros no influyen.
- **Eficiencia:** 95 % con datos normales para $k = 4.685$.
- **Pérdida acotada y no convexa:** puede haber varios mínimos locales; la solución depende del inicio.
- **Punto de quiebre:** hereda el de la escala y del estimador inicial; con mediana y MAD llega a 50 %.
- **Uso en regresión:** es la pérdida estándar de los estimadores MM, que arrancan de un ajuste de alto punto de quiebre.

:::figura[Sin paquetes mal etiquetados: todos los residuos quedan lejos de ±k y la bicuadrada se comporta casi como la media.]{componente="RobustnessLab"}
```yaml
modo: perdidas
funcion: tukey
k: 4.685
atipicos: 0
```
:::

## Errores comunes

- **Arrancar desde la media.** Si la media está muy contaminada, la iteración puede quedarse en un mínimo local equivocado; conviene partir de la mediana.
- **Confundir la bicuadrada con recortar datos.** No usa un corte fijo en los datos, sino un peso que desciende de manera suave.
- **Usar una $k$ pequeña para "ser más robusto".** Con $k$ chica se pierde mucha eficiencia sin ganar punto de quiebre.

:::figura[Otra muestra con Huber: los paquetes mal etiquetados conservan un peso pequeño pero positivo (0.28 el más ligero), mientras con la bicuadrada y k = 2 ese peso llega a 0.]{componente="RobustnessLab"}
```yaml
modo: perdidas
funcion: huber
k: 1.345
atipicos: 3
```
:::

## Conexiones

Es la alternativa redescendiente del [[estimador-m-de-huber]], con una [[funcion-de-influencia]] que regresa a cero. Se usa como pérdida en la [[regresion-robusta]].

## Formulario

:::formula[Pérdida bicuadrada]
$$
\rho_k(u) = \frac{k^2}{6}\Big[1 - \big(1 - (u/k)^2\big)^3\Big] \text{ si } |u| \le k,\qquad \rho_k(u) = \frac{k^2}{6} \text{ si } |u| > k
$$

- $u$: residuo estandarizado; $k$: constante de ajuste.
:::

:::formula[Función ψ]
$$
\psi_k(u) = u\big(1 - (u/k)^2\big)^2\,\mathbf{1}\{|u| \le k\}
$$

- $\psi_k$: derivada de $\rho_k$; $\mathbf{1}\{\cdot\}$: indicadora.
:::

:::formula[Peso IRLS]
$$
w(u) = \big(1 - (u/k)^2\big)^2\,\mathbf{1}\{|u| \le k\}
$$

- $w(u)$: peso del dato con residuo estandarizado $u$.
:::
